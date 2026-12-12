import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServidor } from "@/lib/supabase";

// Link do e-mail de confirmação do Supabase
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const sb = await supabaseServidor();
  const code = url.searchParams.get("code");
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (code) await sb.auth.exchangeCodeForSession(code);
  else if (token_hash && type) await sb.auth.verifyOtp({ token_hash, type });
  return NextResponse.redirect(new URL("/painel", url.origin));
}
