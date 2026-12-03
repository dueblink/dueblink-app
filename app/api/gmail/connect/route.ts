import { NextResponse } from "next/server";
import { requireUser } from "@/lib/requireUser";
import { gmailRateLimit } from "@/lib/rateLimit";
import { gmailConfigured, gmailAllowedFor, googleAuthUrl, newStateNonce, GMAIL_STATE_COOKIE } from "@/lib/gmail";

// Step 1 of connecting Gmail: gives the dashboard the Google sign-in
// address to open. The "state" in it ties Google's answer to this user.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });

  const { success } = await gmailRateLimit.limit(`gmail:user:${user.uid}`);
  if (!success) return NextResponse.json({ ok: false, error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  if (!gmailConfigured() || !gmailAllowedFor(user.email)) {
    return NextResponse.json({ ok: false, error: "Gmail connection isn't set up yet." }, { status: 503 });
  }

  const nonce = newStateNonce();
  const response = NextResponse.json({ ok: true, url: googleAuthUrl(req.url, user.uid, nonce, user.email || undefined) });
  response.cookies.set(GMAIL_STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: !req.url.startsWith("http://localhost"),
    sameSite: "lax",
    path: "/api/gmail",
    maxAge: 10 * 60,
  });
  return response;
}
