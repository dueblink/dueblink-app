import { NextResponse } from "next/server";
import { requireUser } from "@/lib/requireUser";
import { gmailRateLimit } from "@/lib/rateLimit";
import { getGmailConnection, sendViaGmail } from "@/lib/gmail";
import { buildAutomatedReminderContent } from "@/lib/emailService";

// "Send test email": sends a sample reminder from the user's Gmail to
// their own address, so they can see exactly what clients receive.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });

  const { success } = await gmailRateLimit.limit(`gmail:user:${user.uid}`);
  if (!success) return NextResponse.json({ ok: false, error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  const connection = await getGmailConnection(user.uid);
  if (!connection) return NextResponse.json({ ok: false, error: "Gmail isn't connected." }, { status: 400 });

  const subject = "Test from DueBlink: this is how your reminders look";
  const body = "Hi,\n\nThis is a test. Your automatic payment reminders will now be sent from this Gmail address, in your name.\n\nClients who reply will reach you here directly.\n\nDueBlink";
  const content = buildAutomatedReminderContent({ subject, body, replyToShown: false });

  const result = await sendViaGmail(user.uid, {
    fromName: "",
    to: connection.email,
    subject,
    html: content.html,
    text: content.text,
  });

  if (!result.success) {
    return NextResponse.json(
      { ok: false, error: result.reason === "disconnected" ? "Gmail access was removed. Please connect again." : "Couldn't send the test. Please try again." },
      { status: 400 }
    );
  }
  return NextResponse.json({ ok: true, sentTo: connection.email });
}
