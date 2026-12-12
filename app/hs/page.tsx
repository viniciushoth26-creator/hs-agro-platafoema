import Link from "next/link";
import { exigir } from "@/lib/supabase";
import { brl, data, ETAPAS, retorno } from "@/lib/formato";
import { Aviso } from "@/components/ui";

const COLUNAS = ["cadastro", "analise", "oferta", "aceito", "depositado", "repassado"];

export default async function HS({ searchParams }: { searchParams: Promise<{ msg?: string; erro?: string }> }) {
  const busca = await searchParams;
  const { sb } = await exigir("hs");
  const [{ data: pedidos }, { data: docs }, { data: invs }] = await Promise.all([
    sb.from("pedidos").select("*, perfis!pedidos_produtor_id_fkey(nome)").order("criado_em"),
    sb.from("documentos").select("pedido_id,status"),
    sb.from("investidores").select("id,nome"),
  ]);
  const ped = pedidos ?? [];
  const nomeInv = (id: string) => invs?.find((i) => i.id === id)?.nome ?? "";
  const soma = (et: string[], f: (p: any) => number) => ped.filter((p) => et.includes(p.etapa)).reduce((a, p) => a + f(p), 0);
  const ativos = ped.filter((p) => ["repassado", "quitado"].includes(p.etapa)).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));

  return (
    <>
      <div className="row sp"><h1>Painel da equipe HS</h1><Link href="/hs/usuarios" className="btn sm">Usuários e perfis</Link></div>
      <Aviso busca={busca} />
      <div className="kpis">
        <div className="kpi"><b>{ped.filter((p) => !["repassado", "quitado", "cancelado"].includes(p.etapa)).length}</b><span>pedidos em andamento</span></div>
        <div className="kpi"><b>{brl(soma(["aceito"], (p) => +p.valor_aprovado))}</b><span>aguardando depósito</span></div>
        <div className="kpi"><b>{brl(soma(["depositado"], (p) => +p.valor_aprovado))}</b><span>na conta vinculada</span></div>
        <div className="kpi"><b>{brl(soma(["repassado", "quitado"], (p) => +p.valor_aprovado))}</b><span>levados aos produtores</span></div>
        <div className="kpi hl"><b>{brl(soma(["repassado", "quitado"], (p) => (+p.valor_aprovado * +p.taxa_hs) / 100))}</b><span>receita HS</span></div>
      </div>
      <h2>Fila de operações</h2>
      {!ped.length && <p className="vazio">Nenhum pedido ainda. Quando um produtor criar conta e fizer o pedido, ele aparece aqui.</p>}
      <div className="board">
        {COLUNAS.map((c) => {
          const l = ped.filter((p) => p.etapa === c);
          return (
            <div className="col" key={c}>
              <h3><span>{ETAPAS[c].nome}</span><span className="tag">{l.length}</span></h3>
              {l.map((p) => {
                const aguardando = (docs ?? []).filter((d) => d.pedido_id === p.id && d.status === "enviado").length;
                return (
                  <Link key={p.id} href={`/hs/${p.id}`} className="cardp">
                    <strong>{p.perfis?.nome || "Produtor"}</strong>
                    <small>{p.cultura} · {Number(p.area_ha)} ha · {p.uf}</small>
                    <small>{brl(p.valor)}</small>
                    {c === "cadastro" && <small>{aguardando ? `${aguardando} documento(s) para conferir` : "Aguardando produtor"}</small>}
                    {p.investidor_id && <small>{nomeInv(p.investidor_id)}</small>}
                  </Link>
                );
              })}
              {!l.length && <p className="nota">Nenhum</p>}
            </div>
          );
        })}
      </div>
      <section>
        <h2>Acompanhamento das operações</h2>
        {ativos.length ? (
          <div className="scroll"><table>
            <thead><tr><th>Produtor</th><th>Investidor</th><th>Valor</th><th>Devolve</th><th>Vencimento</th><th>Situação</th></tr></thead>
            <tbody>{ativos.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/hs/${p.id}`}>{p.perfis?.nome}</Link></td>
                <td>{nomeInv(p.investidor_id)}</td>
                <td>{brl(p.valor_aprovado)}</td>
                <td>{brl(retorno(+p.valor_aprovado, +p.taxa_aa, p.prazo_aprovado))}</td>
                <td>{data(p.vencimento)}</td>
                <td>{p.etapa === "quitado" ? "Quitado" : "Em dia"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="vazio">Nenhum recurso liberado ainda.</p>}
      </section>
    </>
  );
}
