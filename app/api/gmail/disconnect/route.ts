import { NextResponse } from "next/server";
import { requireUser } from "@/lib/requireUser";
import { gmailRateLimit } from "@/lib/rateLimit";
import { deleteGmailConnection } from "@/lib/gmail";

// Disconnect: removes the saved key and tells Google to cancel the
// permission. Reminders then go out the normal way again.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });

  const { success } = await gmailRateLimit.limit(`gmail:user:${user.uid}`);
  if (!success) return NextResponse.json({ ok: false, error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  try {
    await deleteGmailConnection(user.uid);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Gmail disconnect error:", error);
    return NextResponse.json({ ok: false, error: "Couldn't disconnect. Please try again." }, { status: 500 });
  }
}
