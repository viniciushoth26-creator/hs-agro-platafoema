import type { Metadata } from "next";
import Link from "next/link";
import { usuarioAtual, inicioDo } from "@/lib/supabase";
import { sair } from "./acoes-auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "HS Agro",
  description: "Plataforma que conecta produtores rurais a investidores, com análise da HS e repasse por conta vinculada.",
};

const NOMES = { produtor: "Produtor", investidor: "Investidor", parceiro: "Parceiro", hs: "Equipe HS" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { perfil } = await usuarioAtual();
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <div className="topo-in">
            <Link href={perfil ? inicioDo(perfil.papel) : "/"} className="marca">HS Agro</Link>
            <nav className="row">
              {perfil ? (
                <>
                  <span className="tag claro">{NOMES[perfil.papel]}: {perfil.nome || perfil.email}</span>
                  <form action={sair}><button className="sm claro">Sair</button></form>
                </>
              ) : (
                <>
                  <Link href="/entrar" className="link-claro">Entrar</Link>
                  <Link href="/cadastro" className="btn gold sm">Criar conta</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          A HS Agro organiza o cadastro e a análise. O recurso dos investidores fica em conta vinculada de instituição
          autorizada pelo Banco Central e só é liberado ao produtor depois de confirmado. Nenhuma taxa é cobrada do produtor antes da liberação.
        </footer>
      </body>
    </html>
  );
}
