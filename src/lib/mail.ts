import "server-only";

/**
 * Sends email through Resend's HTTP API. Switched on by two Vercel env vars:
 * RESEND_API_KEY and MAIL_FROM (e.g. "jukilo draw <draw@jukilo.com>").
 */
export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendMail(msg: { to: string; subject: string; html: string; text: string }): Promise<boolean> {
  if (!mailConfigured()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, ...msg }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("sendMail failed", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("sendMail failed", err);
    return false;
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254;
}
