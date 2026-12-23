import { createOpenAI } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import { type NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebaseAdminAuth';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { reminderGenerationRateLimit } from '@/lib/rateLimit';
import {
  formatAmountWithCurrency,
  NATURAL_WRITING_RULES,
  signOffRule,
  cleanReminderText,
  languageRule,
  humanEmailRules,
  formatDueDateLong,
  cleanWorkDescription,
  stripInvoiceNumbers,
} from '@/lib/reminderRules';

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ============================================================
// MONTHLY RESET KEY
// ============================================================
// "15 AI reminders a month" needs something to measure "a month" against.
// Without this, aiRemindersUsed was just a counter that went up forever —
// a free user who generated 15 reminders total was permanently capped,
// not capped per month. Same India-timezone convention the
// automated-reminders route already uses, so "the 1st" means the same
// thing everywhere in the app.
function getIndiaMonthKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).format(date); // e.g. "2026-10"
}

// ============================================================
// GUEST IDENTITY COOKIE
// ============================================================
// Guest usage used to be tracked purely by a guestId the CLIENT generated
// itself and sent in the request body — trivially reset by clearing
// localStorage, or bypassed entirely by sending a fresh random value.
// Now the server is the one who assigns the id, as an HttpOnly cookie
// JavaScript can't read, write, or delete. Clearing localStorage does
// nothing to it; only actually clearing cookies (a much less obvious,
// much less commonly-taken action) resets it — and even that only grants
// a fresh 5, same as before, rather than unlimited resets on demand.
function withGuestCookie(
  response: NextResponse,
  guestId: string,
  isGuest: boolean
): NextResponse {
  if (isGuest) {
    response.cookies.set('db_guest_id', guestId, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      path: '/',
    });
  }
  return response;
}

// ============================================================
// UNIQUENESS SAFEGUARD
// ============================================================
// The prompt already instructs the model to avoid repeating itself,
// but that's a request, not a guarantee. This adds a real check:
// after generation, compare the new reminder's wording against the
// client's stored history. If it's too close to something already
// sent, we regenerate with a stronger instruction instead of just
// hoping the model listened.

type GeneratedReminder = {
  email_subject: string;
  email_body: string;
  whatsapp_message: string;
  sms_text: string;
  psychology_note?: string;
};

function normalizeForComparison(text: string): string[] {
  return (text || '')
    .toLowerCase()
    // Keeps letters of every language (Hindi and Marathi too), not only a-z.
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

// Jaccard similarity over word sets — cheap, no extra API call,
// and a reasonable proxy for "does this read like the same message."
function similarity(a: string, b: string): number {
  const setA = new Set(normalizeForComparison(a));
  const setB = new Set(normalizeForComparison(b));
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const word of setA) {
    if (setB.has(word)) intersection++;
  }
  const unionSize = setA.size + setB.size - intersection;
  return unionSize === 0 ? 0 : intersection / unionSize;
}

const SIMILARITY_THRESHOLD = 0.6;

function tooSimilarToHistory(
  candidate: GeneratedReminder,
  previousReminders: GeneratedReminder[]
): boolean {
  const candidateText = `${candidate.email_body} ${candidate.whatsapp_message} ${candidate.sms_text}`;

  return previousReminders.some((prev) => {
    const prevText = `${prev.email_body || ''} ${prev.whatsapp_message || ''} ${prev.sms_text || ''}`;
    return similarity(candidateText, prevText) >= SIMILARITY_THRESHOLD;
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // ============================================================
    // 0. Verify Firebase authentication / Guest access
    // ============================================================

    const authHeader = req.headers.get('authorization');

    // The client may still send a guestId in the body (older clients do),
    // but it's never trusted for identity — only the server-set cookie is
    // authoritative. If no cookie exists yet, this is a genuinely new
    // guest and the server mints the id itself.
    const existingGuestCookie = req.cookies.get('db_guest_id')?.value?.trim();
    const guestId = existingGuestCookie || crypto.randomUUID();

    let verifiedUserId: string | null = null;

    // ------------------------------------------------------------
    // Logged-in user
    // ------------------------------------------------------------

    if (authHeader?.startsWith('Bearer ')) {
      const idToken = authHeader.substring(7).trim();

      if (!idToken) {
        return NextResponse.json(
          {
            success: false,
            message: 'Authentication token missing',
          },
          { status: 401 }
        );
      }

      try {
        const decodedToken =
          await getAdminAuth().verifyIdToken(idToken);

        verifiedUserId = decodedToken.uid;

        console.log(
          'Verified Reminder User ID:',
          verifiedUserId
        );
      } catch (error) {
        console.error(
          'GENERATE REMINDER AUTH ERROR:',
          error
        );

        return NextResponse.json(
          {
            success: false,
            message: 'Invalid or expired authentication token',
          },
          { status: 401 }
        );
      }
    }

    // ============================================================
    // Rate limit
    // ============================================================
    // Signed-in users are limited per account, so people sharing one
    // office or café Wi-Fi don't use up each other's limit. Guests have
    // no account, so they are still limited by Wi-Fi address (IP).

    const forwardedFor = req.headers.get('x-forwarded-for');
    const ip = forwardedFor?.split(',')[0]?.trim() || 'unknown';

    const rateLimitKey = verifiedUserId
      ? `reminder-generation:user:${verifiedUserId}`
      : `reminder-generation:ip:${ip}`;

    const { success } = await reminderGenerationRateLimit.limit(rateLimitKey);

    if (!success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Too many reminder requests. Please try again later.',
        },
        { status: 429 }
      );
    }

    // ============================================================
    // 1. Check server-side AI reminder usage
    // ============================================================

    const adminDb = getAdminDb();

    let userData: Record<string, any> = {};

    // ------------------------------------------------------------
    // Logged-in user: 15/month or Pro unlimited
    // ------------------------------------------------------------

    if (verifiedUserId) {
      const userRef = adminDb
        .collection('users')
        .doc(verifiedUserId);

      const userSnapshot = await userRef.get();

      if (!userSnapshot.exists) {
        return NextResponse.json(
          {
            success: false,
            message: 'User account not found',
          },
          { status: 404 }
        );
      }

      userData = userSnapshot.data() || {};

      if (!userData.isPro) {
        const currentMonthKey = getIndiaMonthKey(new Date());
        const storedMonthKey = userData.aiRemindersResetMonth || null;

        // A count from a previous month is stale — this user effectively
        // has their full 15 available again, even though the stored
        // number hasn't been reset to 0 yet (that happens lazily, below,
        // only once they actually generate something this month).
        const aiRemindersUsed =
          storedMonthKey === currentMonthKey
            ? Number(userData.aiRemindersUsed || 0)
            : 0;

        if (aiRemindersUsed >= 15) {
          return NextResponse.json(
            {
              success: false,
              message:
                'You have reached your 15 AI reminder limit for this month.',
            },
            { status: 403 }
          );
        }
      }
    }

    // ------------------------------------------------------------
    // Guest user: 5 total free reminders
    // ------------------------------------------------------------

    if (!verifiedUserId) {
      const guestRef = adminDb
        .collection('guestUsage')
        .doc(guestId);

      const guestSnapshot = await guestRef.get();

      const guestData = guestSnapshot.exists
        ? guestSnapshot.data() || {}
        : {};

      const guestRemindersUsed = Number(
        guestData.aiRemindersUsed || 0
      );

      if (guestRemindersUsed >= 5) {
        return withGuestCookie(
          NextResponse.json(
            {
              success: false,
              message:
                'You have used all 5 free AI reminders. Please create an account to continue.',
            },
            { status: 403 }
          ),
          guestId,
          true
        );
      }
    }

    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        "OPENAI_API_KEY is not defined in environment variables."
      );
    }

    // ============================================================
    // Reminder Variation Context
    // ============================================================
    // These are sent by the landing page generator (page.tsx).
    // They are only used to make repeated generations different.

    const previousReminders = Array.isArray(
      body.previousReminders
    )
      ? body.previousReminders.slice(-5)
      : [];

    const variationInstruction =
      typeof body.variationInstruction === 'string' &&
      body.variationInstruction.trim()
        ? body.variationInstruction.trim()
        : 'Use fresh wording and a different communication approach from previous versions.';

    const previousReminderText =
      previousReminders.length > 0
        ? previousReminders
            .map(
              (reminder: any, index: number) => `
Previous Version ${index + 1}:

Email Subject:
${reminder.email_subject || ''}

Email Body:
${reminder.email_body || ''}

WhatsApp:
${reminder.whatsapp_message || ''}

SMS:
${reminder.sms_text || ''}
`
            )
            .join('\n')
        : 'No previous reminders are available.';

    // ============================================================
    // AI GENERATION (with uniqueness-enforcing retry)
    // ============================================================

    // Invoice numbers are never written into reminders any more.
    // Instead the reminder says what the payment is for, e.g. "Website design".
    const workDescription = cleanWorkDescription(body.workDescription);
    const dueDateText = formatDueDateLong(body.dueDate);
    // Negative = not due yet (a heads-up before the due date).
    const daysOverdueNumber = Math.min(3650, Math.max(-30, Math.round(Number(body.daysOverdue ?? 7) || 0)));
    // Same schedule as the automatic emails: heads-up before the due
    // date, first on the due date, follow-up from day 7, final from day 14.
    const stage =
      typeof body.stage === 'string' && body.stage.trim()
        ? body.stage.trim()
        : daysOverdueNumber < 0
          ? 'before'
          : daysOverdueNumber >= 14
            ? 'final'
            : daysOverdueNumber >= 7
              ? 'follow-up'
              : 'first';

    // One clean amount, e.g. "₹5,000" (never "₹ INR 5,000").
    const amountDueText = formatAmountWithCurrency(body.amount, body.currency);

    // The sender's real name, to sign the reminder. Signed-in users use
    // their account name; guests have none, so no name line is written.
    let senderName = String(body.senderName || '').trim();
    if (!senderName && verifiedUserId) {
      senderName = String(userData.name || userData.displayName || '').trim();
      if (!senderName) {
        try {
          const authUser = await getAdminAuth().getUser(verifiedUserId);
          senderName = String(authUser.displayName || '').trim();
        } catch {
          senderName = '';
        }
      }
    }

    const buildPrompt = (extraNote: string) => `
        You are an expert at writing payment follow-ups for agencies, studios and consultants (many of them in India, some working with clients abroad).
        Your goal is to recover payments quickly while maintaining great client relationships.
       
        Details:
        - Client Name: ${body.clientName}
        - Amount Due: ${amountDueText}
        - Days Overdue: ${daysOverdueNumber < 0 ? `not late yet, due in ${Math.abs(daysOverdueNumber)} days` : daysOverdueNumber === 0 ? 'due today' : `${daysOverdueNumber} days`}
        - What the payment is for: ${workDescription || 'not given (just say "the payment")'}
        - Due date: ${dueDateText || 'not given'}
        - Never write any invoice number, bill number or reference code (no "INV-...", no "#123").
        - Tone Preference: ${body.tone || 'professional'}
       
        Tone Guidelines:
        - 'gentle': Use warm, polite, and helpful language. Assume the client simply forgot.
        - 'professional': Use clear, direct, and objective language. Focus on the agreement and a date.
        - 'firm': Use calm, clear, and assertive language. Give a specific deadline and the next step.
          No guilt, no pleading, never talk about your own cash flow or bills, no threats.

        ============================================================
        FRESH REMINDER REQUIREMENTS
        ============================================================

        Every generation must feel freshly written.

        Do NOT simply reuse the same reminder template and replace
        the client name or amount.

        Variation direction for this generation:
        ${variationInstruction}

        Previous generated reminders:
        ${previousReminderText}

        If previous reminders are available:

        - Do NOT copy previous sentences.
        - Do NOT reuse the same opening.
        - Do NOT reuse the same closing.
        - Do NOT reuse the same call-to-action.
        - Do NOT closely imitate previous sentence structures.
        - Do NOT simply replace a few words from a previous reminder.
        - Use genuinely different wording and sentence flow.
        - Where appropriate, use a different communication approach.
        - Keep the selected tone.
        - Keep all payment information accurate.
        - Make Email, WhatsApp, and SMS naturally suited to their channels.
        ${extraNote}

        IMPORTANT:

        Freshness must NEVER override factual accuracy.

        Never invent:
        - Invoice numbers
        - Payment dates
        - Penalties
        - Discounts
        - Legal threats
        - Fees
        - Services
        - Promises

        that were not provided.

        The Amount Due is given above exactly as it should appear.
        Reproduce it exactly as given, including any comma thousand
        separators (e.g. "25,000", not "25000"). Do not reformat,
        round, or remove the separators.

        ============================================================
        OUTPUT RULES
        ============================================================

        EMAIL (subject + body):
        ${humanEmailRules({
          workDescription,
          dueDateText,
          daysOverdue: daysOverdueNumber,
          stage,
          amountText: amountDueText,
          // A follow-up or final written here means earlier ones were sent.
          wroteBefore: stage === 'follow-up' || stage === 'final' || stage === 'stalled',
        })}
        - Do not mention a payment link and do not write any link placeholder
          (a link, if any, is added separately).
        ${signOffRule(senderName)}

        - WhatsApp: 2 to 4 short lines, like a real person texting someone
          they work with. Greet by first name, say ${workDescription ? `it is for "${workDescription}", ` : ''}the amount${dueDateText ? ` and the due date (${dueDateText})` : ''},
          one clear ask, and a short thanks. At most one emoji, only if it
          fits the tone. Never an invoice number.
          ${stage === 'before'
            ? 'This is a friendly heads-up BEFORE the due date: no "overdue", no "reminder", no pressure.'
            : stage === 'final'
              ? 'Final: calm and firm, give the deadline, say this is the last message about it. No legal threats.'
              : stage === 'stalled'
                ? 'Ask what is holding it up and offer to split it or have a quick call.'
                : 'Give two easy options: pay, or reply with a date. Add a short way out like "If it\'s already done, just let me know."'}

        - SMS: Extremely brief (under 160 characters). Amount, ${stage === 'before' ? 'due date' : 'one clear ask'}, and the sender's first name if known.

        - Psychology Note: Explain in one sentence why this specific
          tone and approach is best for this situation.

        ${NATURAL_WRITING_RULES}

        ${languageRule(body.language)}

        Return only the requested structured fields.
      `;

    const MAX_ATTEMPTS = 3;
    let generated: GeneratedReminder | null = null;
    let extraNote = '';

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const attemptResult = await generateObject({
        model: openai('gpt-6-luna'),
        providerOptions: { openai: { reasoningEffort: 'none' } },

        // Slightly higher creativity for more natural variation.
        // Bump it further on retries so a stubbornly similar model
        // has a real chance to actually diverge.
        temperature: attempt === 1 ? 0.85 : 0.95,

        schema: z.object({
          email_subject: z.string(),
          email_body: z.string(),
          whatsapp_message: z.string(),
          sms_text: z.string(),
          psychology_note: z.string(),
        }),

        prompt: buildPrompt(extraNote),
      });

      const candidate = attemptResult.object;
      const duplicate = tooSimilarToHistory(candidate, previousReminders);

      if (!duplicate || attempt === MAX_ATTEMPTS) {
        generated = candidate;
        if (duplicate) {
          // Ran out of attempts — log it so it's visible in server
          // logs, but still return the closest attempt rather than
          // failing the request outright.
          console.warn(
            `Reminder for ${body.clientName}: still similar to a previous version after ${MAX_ATTEMPTS} attempts.`
          );
        }
        break;
      }

      extraNote = `
        NOTE: Your previous attempt (attempt ${attempt}) was too
        similar in wording to an earlier reminder for this client.
        This is attempt ${attempt + 1}. Use a noticeably different
        opening, sentence structure, and phrasing this time — do not
        reuse patterns from your own prior attempt either.
      `;
    }

    const removeInventedInvoiceNumbers = (text: string) => stripInvoiceNumbers(text);

    const finalReminder = generated as GeneratedReminder;

    const result = {
      // Last safety net: no invented invoice numbers and no
      // "[Payment Link]" / "[Your Name]" placeholders ever reach a client.
      object: {
        ...finalReminder,
        email_subject: cleanReminderText(removeInventedInvoiceNumbers(finalReminder.email_subject), senderName),
        email_body: cleanReminderText(removeInventedInvoiceNumbers(finalReminder.email_body), senderName),
        whatsapp_message: cleanReminderText(removeInventedInvoiceNumbers(finalReminder.whatsapp_message), senderName),
        sms_text: cleanReminderText(removeInventedInvoiceNumbers(finalReminder.sms_text), senderName),
      },
    };

    // ============================================================
    // Increment AI reminder usage AFTER successful generation
    // ============================================================

    // Logged-in Free users
    if (verifiedUserId && !userData.isPro) {
      const userRef = adminDb
        .collection('users')
        .doc(verifiedUserId);

      const currentMonthKey = getIndiaMonthKey(new Date());
      const storedMonthKey = userData.aiRemindersResetMonth || null;

      const newCount =
        storedMonthKey === currentMonthKey
          ? Number(userData.aiRemindersUsed || 0) + 1
          : 1; // first generation of a new month — start the count over

      await userRef.set(
        {
          aiRemindersUsed: newCount,
          aiRemindersResetMonth: currentMonthKey,
        },
        { merge: true }
      );
    }

    // Guest users
    if (!verifiedUserId) {
      const guestRef = adminDb
        .collection('guestUsage')
        .doc(guestId);

      const guestSnapshot = await guestRef.get();

      const currentGuestUsage = guestSnapshot.exists
        ? Number(
            guestSnapshot.data()?.aiRemindersUsed || 0
          )
        : 0;

      await guestRef.set(
        {
          aiRemindersUsed: currentGuestUsage + 1,
          updatedAt: new Date(),
        },
        { merge: true }
      );
    }

    return withGuestCookie(
      NextResponse.json(result.object),
      guestId,
      !verifiedUserId
    );

  } catch (error: any) {
    console.error(
      "!!! API ROUTE ERROR !!!",
      error
    );

    return NextResponse.json(
  {
    error: "Internal Server Error",
  },
  {
    status: 500,
  }
);

  }
}