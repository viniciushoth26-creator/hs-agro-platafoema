import { redirect } from "next/navigation";

/** Volta para a página com uma mensagem de sucesso ou de erro na URL. */
export function voltar(caminho: string, r: { msg?: string; erro?: string }): never {
  const q = new URLSearchParams(r as Record<string, string>).toString();
  redirect(`${caminho}${caminho.includes("?") ? "&" : "?"}${q}`);
}

export const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(",", "."));
