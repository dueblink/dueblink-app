// Homepage FAQ. Used in two places, so they always match:
// - the FAQ section people see (app/HomeClient.tsx)
// - the FAQ data Google and AI tools read (app/page.tsx)
export const HOME_FAQS: { q: string; a: string }[] = [
  { q: "Do I need an account?", a: "No. You can try the reminder generator right away. A free account gives you the dashboard and 15 free AI reminders every month, refilled automatically." },
  { q: "How is it different from ChatGPT?", a: "ChatGPT writes one message and forgets. DueBlink remembers every invoice and every follow-up, tells you who to chase today, and makes each reminder a little firmer when a client stays quiet." },
  { q: "What does my client see?", a: "Your normal reminder, plus a short link. It opens a simple page with the amount, a Pay now button (if you added a payment link), and three one-tap answers: I'll pay on a date, I've already paid, or there's a problem. You get an email straight away, and reminders pause until the promised date." },
  { q: "What happens after the final reminder?", a: "DueBlink sends a friendly heads-up 3 days before the due date, then reminders on the due date, day 7 and day 14. After those 3 reminders, more emails rarely help and can annoy a good client. So DueBlink stops emailing and moves them to \"Stalled\" on your dashboard. Once a week it shows you the next step: call them, offer to split the payment, or send a formal final notice with the MSME interest rule. If the client later promises a date and misses it, follow-ups start again." },
  { q: "Do reminders go from my own email?", a: "Yes, on Pro. Connect your Gmail once (Settings, then Continue with Google) and automatic reminders go from your own Gmail address, so clients see an email from you and reply straight to you. DueBlink can only send. It never reads your inbox. Without Gmail, reminders go as \"Your name via DueBlink\" and replies still reach your email." },
  { q: "Does it work with WhatsApp?", a: "Yes. Tap \"Send on WhatsApp\" and WhatsApp opens on your phone with the reminder ready, sent from your own number. DueBlink never sends WhatsApp messages by itself." },
  { q: "Does it work in other languages and currencies?", a: "Yes. Pick English, Hinglish, Hindi or Marathi for each client, and set their currency (₹, $, €, £, AED and more). Your totals are kept separate per currency." },
  { q: "How long until I get paid?", a: "It depends on your client, and DueBlink can't guarantee payment. What it does is make sure every follow-up goes out on time and in the right tone, so your invoices don't get forgotten." },
  { q: "Is it secure?", a: "Yes. DueBlink never accesses your bank account or payment processor. We only store the invoice and client details you enter." }
];
