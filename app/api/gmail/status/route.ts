import { NextResponse } from "next/server";
import { requireUser } from "@/lib/requireUser";
import { getGmailConnection, gmailConfigured, gmailAllowedFor } from "@/lib/gmail";

// Is this user's Gmail connected? (Shown in Account & Settings.)
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await requireUser(req);
  if (!user) return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });

  const connection = await getGmailConnection(user.uid);
  return NextResponse.json({
    ok: true,
    available: gmailConfigured() && gmailAllowedFor(user.email),
    connected: Boolean(connection),
    email: connection?.email || "",
    status: connection?.status || null,
  });
}
