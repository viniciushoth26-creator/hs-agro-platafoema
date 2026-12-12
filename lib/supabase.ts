import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Papel = "produtor" | "investidor" | "parceiro" | "hs";

export async function supabaseServidor() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (lista) => {
          try {
            lista.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // chamado de um Server Component: a renovação da sessão fica com o proxy
          }
        },
      },
    },
  );
}

export async function usuarioAtual() {
  const sb = await supabaseServidor();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { sb, user: null, perfil: null };
  const { data: perfil } = await sb.from("perfis").select("*").eq("id", data.user.id).single();
  return { sb, user: data.user, perfil: perfil as { id: string; papel: Papel; nome: string; email: string } | null };
}

/** Exige login e um dos papéis; senão manda para a página certa. */
export async function exigir(...papeis: Papel[]) {
  const ctx = await usuarioAtual();
  if (!ctx.user || !ctx.perfil) redirect("/entrar");
  if (papeis.length && !papeis.includes(ctx.perfil.papel)) redirect(inicioDo(ctx.perfil.papel));
  return { sb: ctx.sb, user: ctx.user, perfil: ctx.perfil };
}

export function inicioDo(p: Papel) {
  return { produtor: "/produtor", investidor: "/investidor", parceiro: "/parceiro", hs: "/hs" }[p];
}
