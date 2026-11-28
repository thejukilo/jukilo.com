import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { authClient } from "@/lib/auth";

/** Landing spot for links in Supabase emails (confirm sign-up, reset password). */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const raw = searchParams.get("next") ?? "/draw/mine";
  const next = raw.startsWith("/draw") && !raw.startsWith("//") ? raw : "/draw/mine";
  const supabase = await authClient();

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };

  const target = error ? "/draw/login?error=link" : next;
  return NextResponse.redirect(new URL(target, request.url));
}
