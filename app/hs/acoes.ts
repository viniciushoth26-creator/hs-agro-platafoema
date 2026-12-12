"use server";
import { exigir } from "@/lib/supabase";
import { voltar, txt, num } from "@/lib/acao";

async function rpc(f: FormData, fn: string, args: Record<string, unknown>, ok: string) {
  const { sb } = await exigir("hs");
  const id = txt(f, "pedido");
  const { error } = await sb.rpc(fn, args);
  voltar(`/hs/${id}`, error ? { erro: error.message } : { msg: ok });
}

export async function avaliarDocumento(f: FormData) {
  const aprovado = txt(f, "decisao") === "aprovar";
  await rpc(f, "hs_avaliar_documento", { p_doc: txt(f, "doc"), p_aprovado: aprovado, p_motivo: txt(f, "motivo") },
    aprovado ? "Documento aprovado." : "Documento recusado. O produtor foi avisado na área dele.");
}
export async function aprovarDocumentacao(f: FormData) {
  await rpc(f, "hs_aprovar_documentacao", { p_pedido: txt(f, "pedido") }, "Documentação aprovada. Pedido em análise.");
}
export async function pedirPendencia(f: FormData) {
  await rpc(f, "hs_pedir_pendencia", { p_pedido: txt(f, "pedido"), p_texto: txt(f, "texto") }, "Pendência enviada ao produtor.");
}
export async function salvarAnalise(f: FormData) {
  await rpc(f, "hs_salvar_analise", {
    p_pedido: txt(f, "pedido"), p_produtividade: num(f, "produtividade"), p_preco: num(f, "preco"),
    p_nota: txt(f, "nota"), p_garantia: txt(f, "garantia"),
  }, "Análise salva.");
}
export async function enviarInvestidores(f: FormData) {
  await rpc(f, "hs_enviar_investidores", { p_pedido: txt(f, "pedido"), p_investidores: f.getAll("inv").map(String) },
    "Análise enviada aos investidores.");
}
export async function cancelarEnvio(f: FormData) {
  await rpc(f, "hs_cancelar_envio", { p_pedido: txt(f, "pedido") }, "Envio cancelado. Pedido voltou para análise.");
}
export async function confirmarDeposito(f: FormData) {
  await rpc(f, "hs_confirmar_deposito", { p_pedido: txt(f, "pedido") }, "Depósito confirmado.");
}
export async function liberarRecurso(f: FormData) {
  await rpc(f, "hs_liberar_recurso", { p_pedido: txt(f, "pedido") }, "Recurso liberado ao produtor.");
}
export async function registrarQuitacao(f: FormData) {
  await rpc(f, "hs_registrar_quitacao", { p_pedido: txt(f, "pedido") }, "Quitação registrada.");
}
export async function definirPapel(f: FormData) {
  const { sb } = await exigir("hs");
  const { error } = await sb.rpc("hs_definir_papel", { p_email: txt(f, "email"), p_papel: txt(f, "papel") });
  voltar("/hs/usuarios", error ? { erro: error.message } : { msg: "Perfil atualizado." });
}
