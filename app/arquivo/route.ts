import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase";

// Abre um arquivo privado com link temporário (60 s). As regras do Storage decidem quem pode.
export async function GET(req: NextRequest) {
  const caminho = req.nextUrl.searchParams.get("c") ?? "";
  const sb = await supabaseServidor();
  const { data, error } = await sb.storage.from("arquivos").createSignedUrl(caminho, 60);
  if (error || !data) return new NextResponse("Arquivo não encontrado ou sem permissão.", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
