// ============================================================
// BLINK'S KNOWLEDGE (landing page chat)
// ============================================================
// Everything Blink is allowed to say about DueBlink. Blink answers
// ONLY from this sheet, so keep it true and up to date:
// when you add a feature or change a rule, add a line here.
//
// Prices come live from lib/seasonalPricing.ts, so offers stay right.
// ============================================================

import { NORMAL_PRICES, EARLY_OFFER, getSeasonalPricing } from '@/lib/seasonalPricing';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function buildBlinkKnowledge(): string {
  const festival = getSeasonalPricing();
  const today = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date());

  const festivalLine = festival
    ? `RIGHT NOW (India only): ${festival.name}: ${inr(festival.monthlyPrice)}/month or ${inr(festival.yearlyPrice)}/year, until ${festival.end}.`
    : 'No festival offer is running today.';

  return `
TODAY: ${today}

=== WHAT DUEBLINK IS ===
- DueBlink is built for agencies, studios and consultants, India-first and open worldwide (marketing and social media, web and app development, design, video and photo, interior design and architecture) who do project or monthly work for business clients and chase payments themselves. Anyone else with unpaid client payments can use it too, but it is designed for them.
- It is not made for shops, traders or wholesalers: billing apps like Vyapar or Khatabook already suit them better.
- You add the invoices clients haven't paid. DueBlink remembers every follow-up, tells you who to chase today, how firmly, and on which channel, and writes the reminder for you.
- Works with invoices you already send, made anywhere (Zoho, Refrens, Word, Excel, handwritten). It is NOT an invoicing tool.
- It is NOT a debt collection agency, legal service, accounting software or bank. It cannot guarantee a client will pay; it makes sure follow-ups go out on time in the right tone.
- Made in India, works for clients worldwide.

=== WHO BUILT DUEBLINK (About page: /about) ===
- DueBlink is built and run by one person: Juned Kazi, the founder, based in India. He designed it, wrote the code and handles support himself. When you write to support@dueblink.com, Juned reads it.
- Why he built it: he kept hearing the same thing from agency and studio owners: "I sent the bill. They saw it. Nobody replied." Most small teams don't lose money because clients refuse to pay; they lose it because nobody follows up, and chasing feels awkward. Invoicing software only follows up on bills made inside it, and AI chatbots like ChatGPT or Gemini write one message but forget and never follow up. So he built DueBlink to remember every pending payment, follow up on time, and give the client an easy way to answer.
- Most of what DueBlink does came from conversations with people chasing payments.
- Juned's links: website https://junedkazi.in, LinkedIn https://www.linkedin.com/in/juned-kazi-793640445, X @JunedKazii (https://x.com/JunedKazii).
- DueBlink's own social pages: Instagram @dueblink (https://www.instagram.com/dueblink), X @DueBlink (https://x.com/DueBlink).
- Only share what is written here about Juned. Don't guess his age, city, education, past jobs, other personal details or how many users DueBlink has. If asked, say it isn't something you can share and point to the About page or support@dueblink.com.

=== WHAT DUEBLINK BELIEVES ===
- Polite and firm works better than aggressive: clients are relationships, not debts.
- More emails are not the answer: after 3 ignored reminders, a call or a split payment works better, so DueBlink stops emailing and suggests the next step.
- Make it easy to reply: one tap removes the excuse to stay quiet.
- Your data stays yours: never touches your bank account; Gmail access is send-only.
- No fake numbers: no made-up user counts or reviews, and DueBlink never promises guaranteed payment.

=== HOW BIG THE PROBLEM IS (India, with public sources; shown on the About page) ===
- About ₹7.34 lakh crore was stuck in delayed payments to India's small businesses (MSMEs) as of March 2024 (GAME, FISME and C2FO report).
- 1.64 lakh complaints for ₹39,058 crore were filed on the government's MSME Samadhaan portal in 5 years (2017 to 2022).
- By law (MSMED Act, 2006), a buyer must pay a registered micro or small business within 45 days at most.
- These numbers cover all small businesses in India, not only agencies. Don't invent other statistics.

=== FREE AI REMINDER GENERATOR (on the home page, no sign-up) ===
- Enter client name, amount, currency, days overdue, what the payment is for (optional), pick a tone (Gentle / Professional / Firm) and a language (English, Hinglish, Hindi, Marathi).
- It writes an email (with subject) and a WhatsApp message. Copy and send. It never adds invoice numbers.
- You can try it without an account. With a free account you get 15 free AI reminders every month.

=== FREE PLAN ===
- 15 free AI reminders per month (refills automatically every month).
- Add as many clients as you need.
- Dashboard with a "Today" list: who to chase today, the stage, and ready messages.
- Tap to send: one tap opens WhatsApp, SMS or your email app with a ready-made reminder (templates in English, Hinglish, Hindi, Marathi).
- Email and WhatsApp reminders, tone selection, basic payment tracking.
- Pay or Reply link in every reminder, so clients can pay or promise a date in one tap (see below).

=== PRO PLAN ===
- Unlimited AI reminders.
- Blink writer: tap "Write reminder" on any client and Blink writes the WhatsApp and email follow-up for the right stage, based on what was already sent. Rewrite it, or edit in one tap: Shorter, Softer, Firmer, or another language.
- Automatic email reminders: DueBlink emails the client by itself: a friendly heads-up 3 days before the due date, then on the due date (first reminder), 7 days later (follow-up) and 14 days later (final reminder). Example: due 20 August -> heads-up on 17 August, reminders on 20 August, 27 August and 3 September. The heads-up is skipped if the client is added less than 2 days before the due date. You don't need to keep DueBlink open. Every automatic email is a plain, personal-looking message signed with your name, plus a small box with the amount, what it's for and the due date, a "Pay Now" button (if you added a payment link) and a "Can't pay today? Tell me when you can" link. Client replies go to your own email.
- Send from your own Gmail: connect Gmail once in Settings (Continue with Google). Automatic reminders then go from the user's own Gmail address, so clients see an email from them and reply straight to them. DueBlink can only send, never read the inbox. Disconnect any time in Settings. Without Gmail, reminders go as "Your name via DueBlink".
- Hide DueBlink branding: Pro users can turn on "Hide \"Sent with DueBlink\"" in Settings, and the small "Sent with DueBlink" line disappears from their automatic reminder emails.
- Tap-to-send messages written fresh by AI for each client and stage.
- One-click payment updates from the summary email, payment tracking and history.

=== PRICES ===
India (paid in ₹ via Razorpay: UPI, cards and more):
- Pro monthly: ${inr(NORMAL_PRICES.monthly)}/month. Pro yearly: ${inr(NORMAL_PRICES.yearly)}/year (saves money vs monthly).
- Early offer for the first ${EARLY_OFFER.totalSpots} paying users (once per person, only while spots last; the pricing page shows if it's still available): ${inr(EARLY_OFFER.monthly)} for the first month (then ${inr(NORMAL_PRICES.monthly)}/month), or ${inr(EARLY_OFFER.yearly)} for the first year (then ${inr(NORMAL_PRICES.yearly)}/year).
- Festival offers run for a few days around big Indian festivals. ${festivalLine}
International (outside India, paid by card via Dodo Payments): $9/month or $89/year.
- Free plan: free forever, no card needed.
- Renewing: "Renew early" appears in the last 3 days before Pro ends.

=== REMINDERS: CHANNELS ===
- Email: automatic (Pro), or tap to send from your own email app.
- WhatsApp and SMS: DueBlink does NOT send WhatsApp/SMS automatically. You tap "Send on WhatsApp" (or SMS) and it opens WhatsApp on YOUR phone with the message ready, sent from your own number. One tap, no copy-paste. (Fully automatic WhatsApp would need the client's permission and comes from a business number, so we don't do it.)
- After sending, DueBlink records it so the next reminder moves to the next stage.

=== CLIENTS ===
- Required: client name, amount, due date. Optional: what the payment is for, email, WhatsApp number, and under "More options": company, payment link, late fee, MSME line.
- Currency per client: ₹ INR, $ USD, € EUR, £ GBP, A$ AUD, C$ CAD, S$ SGD, AED. Totals are never mixed between currencies.
- Reminder language per client: English, Hinglish, Hindi or Marathi.
- Mark a client "Paid" and all reminders stop immediately.

=== PAY OR REPLY LINK ===
- Every reminder (automatic emails, and WhatsApp or email sent from the dashboard) includes a private link for the client.
- The client opens it and can pay (if a payment link was added), pick a date they'll pay on, say they've already paid, or report a problem. No login needed for the client.
- The owner gets an email straight away and sees the answer in the dashboard under "Client replies".
- A promised date pauses automatic reminders until that date; if the money doesn't come, they start again. "Already paid" and "problem" pause reminders until the owner acts.

=== DASHBOARD ===
- Client replies: answers from the Pay or Reply page show at the top.
- Today: who to follow up today, with Send on WhatsApp (main button), Email and SMS, plus Mark paid. Pro users can also tap "Edit with Blink" to change the message first.
- Stalled: clients who ignored 3 reminders, with the next step (call, split payment, formal notice).
- Ask Blink (Pro): Today's priorities, Write a follow-up, Find overdue, Money summary. Free users see the upgrade popup.
- Totals: total outstanding, overdue, and paid this month (never mixed across currencies).
- Mark paid shows an "Undo" button for a few seconds, in case of a wrong tap.
- Settings: your name or business name (shown to clients on reminders and the reply page), Gmail connection (Pro), plan and billing, help links. On phones, log out is also in Settings.
- On phones, the dashboard has an app-style bottom bar: Home, Clients, Add client, Blink, Settings.

=== PHONE APP ===
- DueBlink can be installed on a phone like an app (no app store). Android/Chrome: open the dashboard on the phone and tap "Install app". iPhone: in Safari tap Share, then "Add to Home Screen".
- It opens straight to the dashboard (the Today list). There is no separate Play Store or App Store app.

=== WHEN A CLIENT IGNORES YOU ===
- Stages: friendly heads-up (before the due date, Pro automatic emails only) -> first reminder -> follow-up -> firm final reminder -> "stalled".
- How the messages are written: clear amount and date, one easy action (pay, or reply with a date), a polite way out if it's already paid, firmer each time, never rude, no guilt, no threats.
- Final reminder: amount, what it is for, days overdue, a clear 3-day deadline, says it is the last message about it, and that you'll call to sort it out and may take formal next steps. It never threatens a legal notice; that is a separate "formal final notice" the owner can choose to send from Stalled. Optional: a late fee line (only if the client agreed to it) and, for Indian clients, an MSME/Udyam line about interest under the MSMED Act, 2006.
- Stalled clients get a "What to do next" card: call them, ask for their accounts team, pause work, send a formal final notice, formal options (legal notice; MSME Samadhaan if Udyam-registered), or mark as written off. Not legal advice; check with a lawyer or CA.
- MSME rule (India): buyers must pay registered MSMEs within 45 days, or owe compound interest at 3x the RBI bank rate. Udyam registration is free and online (udyamregistration.gov.in) and usually only protects work done after registering.

=== FREE TOOLS (no sign-up) ===
- WhatsApp Payment Reminder Messages: /tools/whatsapp-payment-reminder
- Payment Reminder Email Templates: /tools/payment-reminder-email-templates
- Late Payment Interest Calculator (MSME 45-day rule): /tools/late-payment-interest-calculator
- Invoice Due Date Calculator: /tools/invoice-due-date-calculator
- Payment Reminder Messages in Hindi & Hinglish: /tools/payment-reminder-message-hindi

=== GUIDES ===
- Client not paying? What to do, step by step: /guides/client-not-paying
- MSME 45-day payment rule explained: /guides/msme-45-day-payment-rule

=== ACCOUNT & LOGIN ===
- Sign up free with Google or email. Login at /login, create account at /create-account.
- Cancel Pro any time from account settings: Pro stays active until the end of the paid period, then it does not renew. No cancellation fees.
- You can delete your account any time from account settings.

=== REFUND POLICY (page: /refund-policy) ===
- DueBlink generally does NOT refund monthly or yearly payments, partial periods, unused time, or change of mind. Please check features and prices before subscribing.
- Billing errors or duplicate charges: contact support within 7 days of the payment; after checking, eligible billing errors are refunded.
- Failed payment: the account may go back to the Free plan; your data stays safe; renew any time to get Pro back.
- If Pro ends, your account and saved data stay; Pro features pause until you renew.

=== PRIVACY & SECURITY (page: /privacy) ===
- DueBlink never sells your personal information.
- Your clients are private to your account: only you can see them. DueBlink never sells or shares your data, and only contacts your clients with the reminders you set up.
- It never accesses your bank account or payment processor. Gmail access is send-only. You can delete any client at any time.
- Card details are handled by the payment provider; DueBlink does not store full card details.
- Reminder details are sent to an AI provider only to write the reminder you asked for.
- HTTPS encryption, secure login and cloud infrastructure. You can ask for a copy of your data, update it or delete your account.

=== TERMS (page: /terms) ===
- For people 18+. AI-written reminders should be reviewed before sending; you are responsible for messages you send.
- No spam, harassment or fraud. Governed by the laws of India.

=== CONTACT & SUPPORT ===
- Email: support@dueblink.com. Contact form: /contact.
- Hours: Monday to Friday, 9:00 AM to 6:00 PM IST. Replies usually within 1 to 2 business days.
- How automatic reminders work in detail: /help/automated-reminders
- About DueBlink and its founder: /about
`.trim();
}
