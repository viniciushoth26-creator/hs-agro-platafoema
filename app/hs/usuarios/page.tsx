import Link from "next/link";
import { exigir } from "@/lib/supabase";
import { data } from "@/lib/formato";
import { Aviso } from "@/components/ui";
import { definirPapel } from "../acoes";

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ msg?: string; erro?: string }> }) {
  const busca = await searchParams;
  const { sb } = await exigir("hs");
  const { data: perfis } = await sb.from("perfis").select("*").order("criado_em", { ascending: false });
  return (
    <>
      <p><Link href="/hs">← Voltar ao painel</Link></p>
      <h1>Usuários e perfis</h1>
      <Aviso busca={busca} />
      <form action={definirPapel} className="caixa row">
        <label style={{ flex: 2 }}>E-mail da conta<input name="email" type="email" required /></label>
        <label style={{ flex: 1 }}>Perfil<select name="papel"><option value="parceiro">Parceiro</option><option value="hs">Equipe HS</option><option value="investidor">Investidor</option><option value="produtor">Produtor</option></select></label>
        <button className="pri" style={{ alignSelf: "end" }}>Definir perfil</button>
      </form>
      <p className="nota">A pessoa cria a conta em “Criar conta” e depois você define o perfil aqui. Investidores normalmente são cadastrados pelo parceiro.</p>
      <div className="scroll"><table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Desde</th></tr></thead>
        <tbody>{(perfis ?? []).map((u) => <tr key={u.id}><td>{u.nome}</td><td>{u.email}</td><td>{u.papel}</td><td>{data(u.criado_em)}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
