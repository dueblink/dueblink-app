import "server-only";
import { getAdminAuth } from "@/lib/firebaseAdminAuth";

// The signed-in user behind a request ("Authorization: Bearer <Firebase
// ID token>"), or null if there is none or it has expired.
export async function requireUser(req: Request): Promise<{ uid: string; email: string } | null> {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    const decoded = await getAdminAuth().verifyIdToken(header.slice(7).trim());
    return { uid: decoded.uid, email: String(decoded.email || "") };
  } catch {
    return null;
  }
}
