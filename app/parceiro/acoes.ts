"use server";
import { exigir } from "@/lib/supabase";
import { voltar, txt, num } from "@/lib/acao";

export async function cadastrarInvestidor(f: FormData) {
  const { sb, user } = await exigir("parceiro");
  const culturas = f.getAll("culturas").map(String);
  if (!culturas.length) voltar("/parceiro", { erro: "Marque ao menos uma cultura de interesse." });
  const { error } = await sb.from("investidores").insert({
    parceiro_id: user.id,
    nome: txt(f, "nome"), tipo: txt(f, "tipo"), documento: txt(f, "documento"),
    email: txt(f, "email").toLowerCase(), telefone: txt(f, "telefone"),
    capital: num(f, "capital"), ticket_min: num(f, "min"), ticket_max: num(f, "max"), taxa_min: num(f, "taxa"),
    culturas,
  });
  if (error) voltar("/parceiro", { erro: error.code === "23505" ? "Já existe um investidor com esse e-mail." : "Não foi possível cadastrar: " + error.message });
  voltar("/parceiro", { msg: "Investidor cadastrado. Peça para ele criar a conta com esse mesmo e-mail." });
}

export async function alternarInvestidor(f: FormData) {
  const { sb } = await exigir("parceiro");
  const { error } = await sb.from("investidores").update({ ativo: txt(f, "ativo") === "1" }).eq("id", txt(f, "id"));
  voltar("/parceiro", error ? { erro: error.message } : { msg: "Investidor atualizado." });
}
