import { NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebaseAdminAuth";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { replyLinkRateLimit } from "@/lib/rateLimit";
import { getOrCreateReplyCode, replyUrl } from "@/lib/replyCode";

// ============================================================
// PAY OR REPLY: the owner asks for a client's link
// ============================================================
// Used by the dashboard to put the link into WhatsApp and email
// reminders. Only the client's own owner can get it.
// ============================================================

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ ok: false, error: "Login required" }, { status: 401 });
    }

    let userId: string;
    try {
      userId = (await getAdminAuth().verifyIdToken(authHeader.slice(7).trim())).uid;
    } catch {
      return NextResponse.json({ ok: false, error: "Login expired" }, { status: 401 });
    }

    const { success } = await replyLinkRateLimit.limit(`reply-link:user:${userId}`);
    if (!success) {
      return NextResponse.json({ ok: false, error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    const clientId = String(body?.clientId || "");
    if (!clientId) {
      return NextResponse.json({ ok: false, error: "Missing client" }, { status: 400 });
    }

    const clientRef = getAdminDb().collection("clients").doc(clientId);
    const snap = await clientRef.get();
    const data = snap.data();

    if (!snap.exists || !data || data.userId !== userId) {
      return NextResponse.json({ ok: false, error: "Client not found" }, { status: 404 });
    }

    const code = await getOrCreateReplyCode(clientRef, data);
    return NextResponse.json({ ok: true, url: replyUrl(code) });
  } catch (error) {
    console.error("Reply link error:", error);
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
