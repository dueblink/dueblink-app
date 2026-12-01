import "server-only";
import crypto from "crypto";
import type { DocumentReference, DocumentData } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebaseAdmin";

// ============================================================
// PAY OR REPLY LINKS
// ============================================================
// Every client gets a short secret code, used in a link like
// https://www.dueblink.com/p/Ab3xK9mQ2rTz
// The client opens it to pay, promise a date, say they've paid,
// or report a problem. Only the server creates codes, so they
// can't be guessed (12 random characters, about 69 bits).
// ============================================================

export const SITE_URL = "https://www.dueblink.com";

// No look-alike characters (0/O, 1/l/I), so a code read aloud or
// typed from a phone still works.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 12;

export function isValidReplyCode(code: unknown): code is string {
  return typeof code === "string" && /^[a-zA-Z0-9]{12}$/.test(code);
}

function newReplyCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

export function replyUrl(code: string): string {
  return `${SITE_URL}/p/${code}`;
}

// Returns this client's code, creating and saving one the first time.
export async function getOrCreateReplyCode(
  clientRef: DocumentReference<DocumentData>,
  data: DocumentData | undefined
): Promise<string> {
  if (isValidReplyCode(data?.replyCode)) return data!.replyCode;

  const code = newReplyCode();
  await clientRef.update({ replyCode: code });
  return code;
}

// Finds the one client a code belongs to. Two matches (should never
// happen) count as no match, so a link can never show the wrong client.
export async function findClientByReplyCode(code: string) {
  if (!isValidReplyCode(code)) return null;

  const snap = await getAdminDb()
    .collection("clients")
    .where("replyCode", "==", code)
    .limit(2)
    .get();

  if (snap.size !== 1) return null;
  return snap.docs[0];
}

// Today in India as "YYYY-MM-DD" (the server runs on UTC).
export function indiaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// "YYYY-MM-DD" plus a number of days.
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
