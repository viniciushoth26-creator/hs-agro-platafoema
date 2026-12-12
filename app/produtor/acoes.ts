"use server";
import { randomUUID } from "crypto";
import { exigir } from "@/lib/supabase";
import { voltar, txt, num } from "@/lib/acao";
import { DOCUMENTOS, nomeArquivo } from "@/lib/formato";

export async function criarPedido(f: FormData) {
  const { sb, user } = await exigir("produtor");
  if (f.get("lgpd") !== "on") voltar("/produtor?novo=1", { erro: "É preciso autorizar o uso dos dados para enviar o pedido." });
  const { data, error } = await sb.from("pedidos").insert({
    produtor_id: user.id,
    fazenda: txt(f, "fazenda"),
    cidade: txt(f, "cidade"),
    uf: txt(f, "uf").toUpperCase().slice(0, 2),
    area_ha: num(f, "area"),
    cultura: txt(f, "cultura"),
    valor: num(f, "valor"),
    finalidade: txt(f, "finalidade"),
    prazo_meses: Math.round(num(f, "prazo")),
    lgpd_aceite_em: new Date().toISOString(),
    pendencia: "Envie os documentos abaixo.",
  }).select("id").single();
  if (error || !data) voltar("/produtor?novo=1", { erro: "Não foi possível salvar o pedido. Confira os campos." });
  voltar(`/produtor?pedido=${data.id}`, { msg: "Pedido criado. Agora envie os documentos." });
}

export async function enviarDocumento(f: FormData) {
  const { sb } = await exigir("produtor");
  const pedido = txt(f, "pedido");
  const tipo = txt(f, "tipo");
  const arq = f.get("arquivo");
  const volta = `/produtor?pedido=${pedido}`;
  if (!(arq instanceof File) || arq.size === 0) voltar(volta, { erro: "Escolha um arquivo." });
  if (arq.size > 10 * 1024 * 1024) voltar(volta, { erro: "O arquivo passa de 10 MB." });
  if (!DOCUMENTOS.some(([k]) => k === tipo)) voltar(volta, { erro: "Tipo de documento inválido." });
  const caminho = `${pedido}/${tipo}-${randomUUID()}-${nomeArquivo(arq.name)}`;
  const up = await sb.storage.from("arquivos").upload(caminho, arq, { contentType: arq.type || undefined });
  if (up.error) voltar(volta, { erro: "Falha ao enviar o arquivo. O pedido pode não estar mais em cadastro." });
  const nome = DOCUMENTOS.find(([k]) => k === tipo)![1];
  const { error } = await sb.from("documentos").insert({ pedido_id: pedido, tipo, arquivo: caminho, nome_arquivo: nome });
  if (error) voltar(volta, { erro: "Arquivo enviado, mas não foi registrado. Tente de novo." });
  voltar(volta, { msg: "Documento recebido. A equipe HS vai conferir." });
}
