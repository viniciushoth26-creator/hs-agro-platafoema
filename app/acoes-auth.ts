"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { supabaseServidor, inicioDo, type Papel } from "@/lib/supabase";

export type Estado = { erro?: string; ok?: string } | undefined;

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const sb = await supabaseServidor();
  const { data, error } = await sb.auth.signInWithPassword({
    email: String(f.get("email")).trim(),
    password: String(f.get("senha")),
  });
  if (error) return { erro: "E-mail ou senha incorretos, ou e-mail ainda não confirmado." };
  const { data: p } = await sb.from("perfis").select("papel").eq("id", data.user.id).single();
  redirect(inicioDo((p?.papel ?? "produtor") as Papel));
}

export async function cadastrar(_: Estado, f: FormData): Promise<Estado> {
  const sb = await supabaseServidor();
  const senha = String(f.get("senha"));
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const { error } = await sb.auth.signUp({
    email: String(f.get("email")).trim(),
    password: senha,
    options: {
      emailRedirectTo: (await siteUrl()) + "/auth/confirmar",
      data: {
        nome: String(f.get("nome")).trim(),
        telefone: String(f.get("telefone")).trim(),
        documento: String(f.get("documento")).trim(),
      },
    },
  });
  if (error) return { erro: "Não foi possível criar a conta: " + error.message };
  return { ok: "Conta criada. Enviamos um e-mail de confirmação: clique no link e depois entre." };
}

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
}

export async function sair() {
  const sb = await supabaseServidor();
  await sb.auth.signOut();
  redirect("/");
}
