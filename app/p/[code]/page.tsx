import type { Metadata } from "next";
import { getAdminAuth } from "@/lib/firebaseAdminAuth";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { findClientByReplyCode, indiaToday } from "@/lib/replyCode";
import { formatAmountWithCurrency, formatDueDateLong, cleanWorkDescription } from "@/lib/reminderRules";
import ReplyClient from "./ReplyClient";

// ============================================================
// PAY OR REPLY PAGE (for the owner's client, no login)
// ============================================================
// The link in a reminder opens this page. The client sees what the
// payment is, can pay, or answers in one tap. Never shown in Google.
// ============================================================

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment request | DueBlink",
  robots: { index: false, follow: false },
};

// Only real web links become a "Pay now" button.
function safePaymentLink(value: unknown): string {
  const link = String(value ?? "").trim();
  try {
    const url = new URL(link);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

async function ownerName(userId: string, saved: unknown): Promise<string> {
  const fromProfile = String(saved ?? "").trim();
  if (fromProfile) return fromProfile;
  try {
    return (await getAdminAuth().getUser(userId)).displayName?.trim() || "";
  } catch {
    return "";
  }
}

export default async function PayOrReplyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const clientDoc = await findClientByReplyCode(code);
  const client = clientDoc?.data();

  if (!clientDoc || !client || client.status === "Deleted" || client.isDeleted === true) {
    return <ReplyClient code={code} state="invalid" />;
  }

  const userSnap = await getAdminDb().collection("users").doc(String(client.userId)).get();
  const sender = await ownerName(String(client.userId), userSnap.data()?.name);

  const dueDate = String(client.dueDate || "").slice(0, 10);
  const today = indiaToday();
  let daysLate = 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    const [y, m, d] = dueDate.split("-").map(Number);
    const [ty, tm, td] = today.split("-").map(Number);
    daysLate = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / 86400000);
  }

  const settled = client.status === "Paid" || client.status === "Written off";
  const response = client.clientResponse
    ? { type: String(client.clientResponse.type || ""), date: client.clientResponse.date || null }
    : null;

  return (
    <ReplyClient
      code={code}
      state={settled ? "settled" : "open"}
      senderName={sender}
      clientFirstName={String(client.name || "").trim().split(/\s+/)[0] || ""}
      amountText={formatAmountWithCurrency(client.amount, client.currency)}
      workDescription={cleanWorkDescription(client.workDescription)}
      dueDateText={dueDate ? formatDueDateLong(dueDate) : ""}
      daysLate={daysLate}
      paymentLink={safePaymentLink(client.paymentLink)}
      today={today}
      previous={response}
    />
  );
}
