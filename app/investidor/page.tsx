import { exigir } from "@/lib/supabase";
import { brl, data, retorno } from "@/lib/formato";
import { Aviso } from "@/components/ui";
import { responder, enviarComprovante } from "./acoes";

export default async function Investidor({ searchParams }: { searchParams: Promise<{ msg?: string; erro?: string }> }) {
  const busca = await searchParams;
  const { sb, user } = await exigir("investidor");
  const { data: eu } = await sb.from("investidores").select("*").eq("usuario_id", user.id).single();
  if (!eu) return <p className="msg warn">Sua conta ainda não está ligada a um cadastro de investidor. Fale com o parceiro que te cadastrou.</p>;
  const [{ data: ofertas }, { data: pedidos }] = await Promise.all([
    sb.from("ofertas").select("*").eq("investidor_id", eu.id).order("criado_em", { ascending: false }),
    sb.from("pedidos").select("*"),
  ]);
  const P = (id: string) => (pedidos ?? []).find((p) => p.id === id);
  const abertas = (ofertas ?? []).filter((o) => o.status === "aguardando" && P(o.pedido_id)?.etapa === "oferta");
  const meus = (pedidos ?? []).filter((p) => p.investidor_id === eu.id);
  const depositar = meus.filter((p) => p.etapa === "aceito");
  const carteira = meus.filter((p) => ["depositado", "repassado", "quitado"].includes(p.etapa));
  const comprometido = meus.filter((p) => ["aceito", "depositado", "repassado"].includes(p.etapa)).reduce((a, p) => a + +p.valor_aprovado, 0);
  const conta = process.env.NEXT_PUBLIC_CONTA_VINCULADA ?? "A definir";

  return (
    <>
      <h1>{eu.nome}</h1>
      <p className="nota">{eu.tipo} · capital livre {brl(+eu.capital - comprometido)} · interesse em {eu.culturas.join(", ")}</p>
      <Aviso busca={busca} />

      {depositar.length > 0 && (
        <section>
          <h2>Depósitos pendentes</h2>
          {depositar.map((p) => (
            <div key={p.id} className="caixa" style={{ marginBottom: 12 }}>
              <div className="row sp"><div><b>{p.fazenda}</b><p className="nota">{p.cidade}/{p.uf} · {p.cultura}</p></div><div className="big">{brl(p.valor_aprovado)}</div></div>
              <p>Deposite na conta vinculada da operação: <b>{conta}</b>. Identificação: <b>{p.id.slice(0, 8).toUpperCase()}</b>.</p>
              {p.deposito_arquivo ? <p className="msg ok">Comprovante enviado. Aguardando a HS confirmar no extrato.</p> : (
                <form action={enviarComprovante} className="row">
                  <input type="hidden" name="pedido" value={p.id} />
                  <input type="file" name="arquivo" accept="image/*,.pdf" required style={{ maxWidth: 280 }} />
                  <button className="gold">Enviar comprovante</button>
                </form>
              )}
            </div>
          ))}
        </section>
      )}

      <section>
        <h2>Oportunidades para analisar ({abertas.length})</h2>
        {abertas.length ? abertas.map((o) => {
          const p = P(o.pedido_id)!;
          const receita = +p.area_ha * +(p.produtividade ?? 0) * +(p.preco ?? 0);
          return (
            <div key={o.id} className="caixa" style={{ marginBottom: 14 }}>
              <div className="row sp">
                <div><h3>{p.fazenda}</h3><p className="nota">{p.cidade}/{p.uf} · {Number(p.area_ha)} ha de {p.cultura}</p></div>
                <span className="row">{p.nota && <span className="tag">Nota HS: {p.nota}</span>}<span className="tag ok">Documentos aprovados</span></span>
              </div>
              <div className="grid" style={{ margin: "12px 0" }}>
                <div><span className="nota">Pedido</span><div className="big">{brl(p.valor)}</div><span className="nota">{p.finalidade}, {p.prazo_meses} meses</span></div>
                <div><span className="nota">Receita estimada da safra</span><div className="big">{brl(receita)}</div></div>
                <div><span className="nota">Garantia</span><div style={{ fontWeight: 600 }}>{p.garantia || "A combinar"}</div></div>
              </div>
              <form action={responder}>
                <input type="hidden" name="oferta" value={o.id} />
                <div className="grid">
                  <label>Taxa (% ao ano)<input name="taxa" type="number" step="0.1" defaultValue={Number(eu.taxa_min) || 12} /></label>
                  <label>Prazo (meses)<input name="prazo" type="number" defaultValue={p.prazo_meses} /></label>
                  <label>Motivo, se não tiver interesse<input name="motivo" /></label>
                </div>
                <div className="row" style={{ marginTop: 12 }}>
                  <button name="decisao" value="sim" className="pri">Quero financiar {brl(p.valor)}</button>
                  <button name="decisao" value="nao" className="bad-btn">Não tenho interesse</button>
                </div>
              </form>
            </div>
          );
        }) : <p className="vazio">Nenhuma análise nova. Quando a HS aprovar um produtor do seu perfil, ele aparece aqui.</p>}
      </section>

      <section>
        <h2>Minha carteira</h2>
        {carteira.length ? (
          <>
            <div className="kpis">
              <div className="kpi"><b>{brl(carteira.reduce((a, p) => a + +p.valor_aprovado, 0))}</b><span>investido</span></div>
              <div className="kpi hl"><b>{brl(carteira.reduce((a, p) => a + retorno(+p.valor_aprovado, +p.taxa_aa, p.prazo_aprovado), 0))}</b><span>retorno esperado</span></div>
            </div>
            <div className="scroll"><table>
              <thead><tr><th>Operação</th><th>Investido</th><th>Taxa</th><th>Recebe</th><th>Vencimento</th><th>Situação</th></tr></thead>
              <tbody>{carteira.map((p) => (
                <tr key={p.id}>
                  <td>{p.fazenda} ({p.uf})</td><td>{brl(p.valor_aprovado)}</td><td>{Number(p.taxa_aa)}% a.a.</td>
                  <td>{brl(retorno(+p.valor_aprovado, +p.taxa_aa, p.prazo_aprovado))}</td>
                  <td>{data(p.vencimento) || "Após a liberação"}</td>
                  <td>{{ depositado: "Depósito confirmado", repassado: "Recurso com o produtor", quitado: "Recebido" }[p.etapa as string]}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </>
        ) : <p className="vazio">Nenhuma operação financiada ainda.</p>}
      </section>
    </>
  );
}
