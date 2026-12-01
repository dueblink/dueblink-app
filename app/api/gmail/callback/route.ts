import { NextResponse } from "next/server";
import { readOAuthState, exchangeCode, fetchGoogleEmail, saveGmailConnection, revokeGoogleToken, GMAIL_STATE_COOKIE } from "@/lib/gmail";

// Step 2 of connecting Gmail: Google sends the user back here after
// they press "Allow". We check it's really them, keep the sending key
// (locked), and return them to the dashboard settings.
export const dynamic = "force-dynamic";

function back(req: Request, result: string) {
  const origin = new URL(req.url).origin;
  const response = NextResponse.redirect(`${origin}/dashboard?gmail=${encodeURIComponent(result)}`);
  response.cookies.delete({ name: GMAIL_STATE_COOKIE, path: "/api/gmail" });
  return response;
}

function cookieValue(req: Request, name: string): string {
  const match = (req.headers.get("cookie") || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;

    // They pressed "Cancel" on Google's screen.
    if (params.get("error")) return back(req, "cancelled");

    const state = readOAuthState(params.get("state") || "");
    const code = params.get("code") || "";
    // The state must be signed by us AND match the cookie in this browser.
    if (!state || !code || state.nonce !== cookieValue(req, GMAIL_STATE_COOKIE)) return back(req, "error");
    const userId = state.userId;

    const tokens = await exchangeCode(code, req.url);
    if (!tokens.access_token || !tokens.refresh_token) return back(req, "error");

    // They unticked "Send email on your behalf": nothing to save.
    if (!String(tokens.scope || "").includes("https://www.googleapis.com/auth/gmail.send")) {
      await revokeGoogleToken(tokens.refresh_token);
      return back(req, "no-permission");
    }

    const email = await fetchGoogleEmail(tokens.access_token);
    if (!email) return back(req, "error");

    await saveGmailConnection(userId, email, tokens.refresh_token);
    return back(req, "connected");
  } catch (error) {
    console.error("Gmail callback error:", error);
    return back(req, "error");
  }
}
