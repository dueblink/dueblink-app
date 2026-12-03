import "server-only";
import crypto from "crypto";
import { getAdminDb } from "@/lib/firebaseAdmin";

// ============================================================
// SEND FROM THE OWNER'S OWN GMAIL
// ============================================================
// The owner connects Gmail once (Google login, "Allow"). DueBlink
// then sends their automatic reminders from their own address.
// - Permission asked: send email only. DueBlink can never read,
//   delete or change anything in their inbox.
// - The Google key that allows sending is stored locked (AES-256-GCM)
//   in emailConnections/{userId}, a collection only the server can
//   read (the Firestore rules give browsers no access to it).
// - If Gmail stops working (password changed, access removed), the
//   connection is marked "error" and reminders go out the normal way.
// No extra packages: Google's sign-in and Gmail APIs are called
// directly with fetch.
// ============================================================

export const GMAIL_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.send",
];

const COLLECTION = "emailConnections";

function env(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error(`${name} is not configured`);
  return value.trim();
}

export function gmailConfigured(): boolean {
  return Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_TOKEN_KEY);
}

// While Google is reviewing the Gmail permission, only the emails in
// GMAIL_ALLOWED_EMAILS (comma separated) can connect Gmail. Everyone
// else sees "Coming soon". After Google approves, delete that variable
// in Vercel and Gmail opens for everyone.
export function gmailAllowedFor(email: string | null | undefined): boolean {
  const list = String(process.env.GMAIL_ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return true;
  return list.includes(String(email || "").trim().toLowerCase());
}

// Must match the redirect URIs added in Google Cloud exactly.
export function gmailRedirectUri(requestUrl: string): string {
  const origin = new URL(requestUrl).origin;
  return origin.startsWith("http://localhost")
    ? `${origin}/api/gmail/callback`
    : "https://www.dueblink.com/api/gmail/callback";
}

// ---------- locking the Google key ----------

function encryptionKey(): Buffer {
  const key = Buffer.from(env("GMAIL_TOKEN_KEY"), "base64");
  if (key.length !== 32) throw new Error("GMAIL_TOKEN_KEY must be 32 bytes (base64)");
  return key;
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, data].map((b) => b.toString("base64")).join(".");
}

function decryptSecret(locked: string): string {
  const [iv, tag, data] = locked.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

// ---------- the "state" that ties Google's answer to the right user ----------

function sign(value: string): string {
  return crypto.createHmac("sha256", env("GMAIL_TOKEN_KEY")).update(value).digest("base64url");
}

// The nonce is also saved in a cookie in the user's own browser, and
// the callback checks both match. So nobody can trick another person
// into connecting their Gmail to someone else's DueBlink account.
export const GMAIL_STATE_COOKIE = "dueblink_gmail_state";

export function newStateNonce(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function createOAuthState(userId: string, nonce: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, e: Date.now() + 10 * 60 * 1000, n: nonce })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readOAuthState(state: string): { userId: string; nonce: string } | null {
  const [payload, signature] = String(state || "").split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.u || !data.e || !data.n || Date.now() > data.e) return null;
    return { userId: String(data.u), nonce: String(data.n) };
  } catch {
    return null;
  }
}

export function googleAuthUrl(requestUrl: string, userId: string, nonce: string, loginHint?: string): string {
  const params = new URLSearchParams({
    client_id: env("GMAIL_CLIENT_ID"),
    redirect_uri: gmailRedirectUri(requestUrl),
    response_type: "code",
    scope: GMAIL_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: createOAuthState(userId, nonce),
  });
  if (loginHint) params.set("login_hint", loginHint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

// ---------- talking to Google ----------

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  scope?: string;
  error?: string;
  error_description?: string;
};

export async function exchangeCode(code: string, requestUrl: string): Promise<TokenResponse> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env("GMAIL_CLIENT_ID"),
      client_secret: env("GMAIL_CLIENT_SECRET"),
      redirect_uri: gmailRedirectUri(requestUrl),
      grant_type: "authorization_code",
    }),
  });
  return (await response.json().catch(() => ({}))) as TokenResponse;
}

export async function fetchGoogleEmail(accessToken: string): Promise<string> {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await response.json().catch(() => ({}));
  return typeof data.email === "string" ? data.email : "";
}

async function accessTokenFrom(refreshToken: string): Promise<{ token?: string; revoked?: boolean }> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("GMAIL_CLIENT_ID"),
      client_secret: env("GMAIL_CLIENT_SECRET"),
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const data = (await response.json().catch(() => ({}))) as TokenResponse;
  if (data.access_token) return { token: data.access_token };
  return { revoked: data.error === "invalid_grant" };
}

export async function revokeGoogleToken(refreshToken: string): Promise<void> {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).catch(() => {});
}

// ---------- saved connections ----------

export type GmailConnection = {
  email: string;
  status: "active" | "error";
};

export async function saveGmailConnection(userId: string, email: string, refreshToken: string) {
  await getAdminDb().collection(COLLECTION).doc(userId).set({
    provider: "gmail",
    email,
    encryptedRefreshToken: encryptSecret(refreshToken),
    status: "active",
    connectedAt: new Date(),
    lastError: null,
  });
}

export async function getGmailConnection(userId: string): Promise<GmailConnection | null> {
  const snap = await getAdminDb().collection(COLLECTION).doc(userId).get();
  const data = snap.data();
  if (!snap.exists || !data?.email) return null;
  return { email: String(data.email), status: data.status === "active" ? "active" : "error" };
}

export async function deleteGmailConnection(userId: string): Promise<void> {
  const ref = getAdminDb().collection(COLLECTION).doc(userId);
  const data = (await ref.get()).data();
  if (data?.encryptedRefreshToken) {
    try {
      await revokeGoogleToken(decryptSecret(String(data.encryptedRefreshToken)));
    } catch {
      // Key unreadable: deleting the record is still enough.
    }
  }
  await ref.delete();
}

// ---------- sending ----------

// "=?UTF-8?B?...?=" so Hindi, Marathi and ₹ show correctly in the subject
// and the sender name.
function encodeHeader(text: string): string {
  return `=?UTF-8?B?${Buffer.from(text, "utf8").toString("base64")}?=`;
}

function cleanName(name: string): string {
  return String(name || "").replace(/["<>\r\n\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

function wrap76(base64: string): string {
  return base64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
}

function buildMime(opts: { fromName: string; fromEmail: string; to: string; subject: string; html: string; text: string }): string {
  const boundary = `dueblink_${crypto.randomBytes(12).toString("hex")}`;
  const from = cleanName(opts.fromName)
    ? `${encodeHeader(cleanName(opts.fromName))} <${opts.fromEmail}>`
    : opts.fromEmail;
  const lines = [
    `From: ${from}`,
    `To: ${opts.to.replace(/[\r\n]/g, "")}`,
    `Subject: ${encodeHeader(opts.subject.replace(/[\r\n]/g, " "))}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrap76(Buffer.from(opts.text, "utf8").toString("base64")),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrap76(Buffer.from(opts.html, "utf8").toString("base64")),
    `--${boundary}--`,
    "",
  ];
  return lines.join("\r\n");
}

export type GmailSendResult =
  | { success: true; from: string }
  | { success: false; reason: "not_connected" | "disconnected" | "failed" };

// Sends one email from the owner's Gmail. Never throws.
export async function sendViaGmail(
  userId: string,
  message: { fromName: string; to: string; subject: string; html: string; text: string }
): Promise<GmailSendResult> {
  try {
    if (!gmailConfigured()) return { success: false, reason: "not_connected" };

    const ref = getAdminDb().collection(COLLECTION).doc(userId);
    const data = (await ref.get()).data();
    if (!data?.encryptedRefreshToken || data.status !== "active" || !data.email) {
      return { success: false, reason: "not_connected" };
    }

    const access = await accessTokenFrom(decryptSecret(String(data.encryptedRefreshToken)));
    if (!access.token) {
      if (access.revoked) {
        await ref.update({ status: "error", lastError: "Google access was removed or expired. Please connect Gmail again.", lastErrorAt: new Date() });
        return { success: false, reason: "disconnected" };
      }
      return { success: false, reason: "failed" };
    }

    const raw = Buffer.from(
      buildMime({ fromName: message.fromName, fromEmail: String(data.email), to: message.to, subject: message.subject, html: message.html, text: message.text }),
      "utf8"
    ).toString("base64url");

    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${access.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`Gmail send failed for ${userId}: ${response.status} ${detail.slice(0, 300)}`);
      if (response.status === 401 || response.status === 403) {
        await ref.update({ status: "error", lastError: "Gmail refused to send. Please connect Gmail again.", lastErrorAt: new Date() });
        return { success: false, reason: "disconnected" };
      }
      return { success: false, reason: "failed" };
    }

    await ref.update({ lastUsedAt: new Date() });
    return { success: true, from: String(data.email) };
  } catch (error) {
    console.error(`Gmail send error for ${userId}:`, error);
    return { success: false, reason: "failed" };
  }
}
