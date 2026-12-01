import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth } from "@/lib/firebaseAdminAuth";
import { clientReplyRateLimit } from "@/lib/rateLimit";
import { findClientByReplyCode, indiaToday, addDays } from "@/lib/replyCode";
import { formatAmountWithCurrency, formatDueDateLong, cleanWorkDescription } from "@/lib/reminderRules";
import { sendOwnerClientReplyEmail, type ClientReplyType } from "@/lib/emailService";

// ============================================================
// PAY OR REPLY: the client's answer
// ============================================================
// The client (no login) answers from the /p/<code> page:
//   promise = "I'll pay on <date>"  -> reminders pause until that date
//   paid    = "I've already paid"   -> reminders pause until the owner checks
//   issue   = "There's a problem"   -> reminders stop until the owner acts
// The owner gets an email straight away.
// ============================================================

export const dynamic = "force-dynamic";

const MAX_NOTE = 300;
const MAX_PROMISE_DAYS = 60;

function visitorKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  return `client-reply:ip:${ip}`;
}

// Plain text only: no control characters, no HTML-looking brackets.
function cleanNote(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, MAX_NOTE);
}

export async function POST(req: Request) {
  try {
    const { success } = await clientReplyRateLimit.limit(visitorKey(req));
    if (!success) {
      return NextResponse.json(
        { ok: false, error: "Too many tries. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const code = String(body?.code || "");
    const type = body?.type as ClientReplyType;
    const note = cleanNote(body?.note);

    if (type !== "promise" && type !== "paid" && type !== "issue") {
      return NextResponse.json({ ok: false, error: "Please choose an option." }, { status: 400 });
    }

    const clientDoc = await findClientByReplyCode(code);
    if (!clientDoc) {
      return NextResponse.json({ ok: false, error: "This link is not valid." }, { status: 404 });
    }

    const client = clientDoc.data() || {};

    // Already settled: nothing to change.
    if (client.status === "Paid" || client.status === "Written off" || client.status === "Deleted" || client.isDeleted === true) {
      return NextResponse.json({ ok: true, closed: true });
    }

    // Check the answer.
    let promisedDate: string | null = null;
    if (type === "promise") {
      const date = String(body?.date || "");
      const today = indiaToday();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > addDays(today, MAX_PROMISE_DAYS)) {
        return NextResponse.json(
          { ok: false, error: `Please pick a date between today and the next ${MAX_PROMISE_DAYS} days.` },
          { status: 400 }
        );
      }
      promisedDate = date;
    }

    if (type === "issue" && note.length < 3) {
      return NextResponse.json(
        { ok: false, error: "Please write a few words about the problem." },
        { status: 400 }
      );
    }

    const previous = client.clientResponse || null;
    const unchanged =
      previous &&
      previous.type === type &&
      (previous.date || null) === promisedDate &&
      (previous.note || "") === note;

    const response = {
      type,
      date: promisedDate,
      note,
      at: new Date(),
    };

    await clientDoc.ref.update({
      clientResponse: response,
      // Read by the reminder job: pause / stop automatic reminders.
      followUpHold: type,
      holdUntil: promisedDate,
      clientResponseSeen: false,
      clientReplies: FieldValue.arrayUnion(response),
    });

    // Tell the owner, unless the client just pressed the same answer again.
    if (!unchanged && client.userId) {
      try {
        const owner = await getAdminAuth().getUser(String(client.userId));
        if (owner.email) {
          await sendOwnerClientReplyEmail(owner.email, {
            clientName: String(client.name || "Your client"),
            amountText: formatAmountWithCurrency(client.amount, client.currency),
            workDescription: cleanWorkDescription(client.workDescription) || undefined,
            type,
            promisedDateText: promisedDate ? formatDueDateLong(promisedDate) : undefined,
            note: note || undefined,
          });
        }
      } catch (emailError) {
        // The reply is saved either way; the owner also sees it on the dashboard.
        console.error("Client reply: owner email failed:", emailError);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Client reply error:", error);
    return NextResponse.json({ ok: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
