"use server";
import { randomUUID } from "crypto";
import { exigir } from "@/lib/supabase";
import { voltar, txt, num } from "@/lib/acao";
import { nomeArquivo } from "@/lib/formato";

export async function responder(f: FormData) {
  const { sb } = await exigir("investidor");
  const aceitar = txt(f, "decisao") === "sim";
  const { error } = await sb.rpc("investidor_responder", {
    p_oferta: txt(f, "oferta"), p_aceitar: aceitar,
    p_taxa: aceitar ? num(f, "taxa") : null, p_prazo: aceitar ? Math.round(num(f, "prazo")) : null, p_motivo: txt(f, "motivo"),
  });
  voltar("/investidor", error ? { erro: error.message } : { msg: aceitar ? "Pronto. Agora faça o depósito na conta vinculada e envie o comprovante." : "Resposta registrada." });
}

export async function enviarComprovante(f: FormData) {
  const { sb } = await exigir("investidor");
  const pedido = txt(f, "pedido");
  const arq = f.get("arquivo");
  if (!(arq instanceof File) || arq.size === 0) voltar("/investidor", { erro: "Escolha o comprovante." });
  if (arq.size > 10 * 1024 * 1024) voltar("/investidor", { erro: "O arquivo passa de 10 MB." });
  const caminho = `${pedido}/deposito-${randomUUID()}-${nomeArquivo(arq.name)}`;
  const up = await sb.storage.from("arquivos").upload(caminho, arq, { contentType: arq.type || undefined });
  if (up.error) voltar("/investidor", { erro: "Falha ao enviar o comprovante." });
  const { error } = await sb.rpc("investidor_registrar_deposito", { p_pedido: pedido, p_arquivo: caminho });
  voltar("/investidor", error ? { erro: error.message } : { msg: "Comprovante enviado. A HS confere o extrato e libera o recurso ao produtor." });
}
