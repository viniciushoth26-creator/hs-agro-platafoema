import Link from "next/link";
import { notFound } from "next/navigation";
import { exigir } from "@/lib/supabase";
import { brl, data, CULTURAS, DOCUMENTOS, retorno } from "@/lib/formato";
import { EtapaTag, Historico, Aviso } from "@/components/ui";
import * as A from "../acoes";

type Busca = { msg?: string; erro?: string };

export default async function PedidoHS({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Busca> }) {
  const { id } = await params;
  const busca = await searchParams;
  const { sb } = await exigir("hs");
  const { data: p } = await sb.from("pedidos").select("*, perfis!pedidos_produtor_id_fkey(nome,email,telefone,documento)").eq("id", id).single();
  if (!p) notFound();
  const [{ data: docs }, { data: eventos }, { data: invs }, { data: ofertas }, { data: comprometidos }] = await Promise.all([
    sb.from("documentos").select("*").eq("pedido_id", id).order("criado_em", { ascending: false }),
    sb.from("eventos").select("*").eq("pedido_id", id).order("criado_em", { ascending: false }),
    sb.from("investidores").select("*").eq("ativo", true).order("nome"),
    sb.from("ofertas").select("*").eq("pedido_id", id),
    sb.from("pedidos").select("investidor_id,valor_aprovado").in("etapa", ["aceito", "depositado", "repassado"]),
  ]);
  const prod = p.produtividade ?? CULTURAS[p.cultura]?.prod ?? 0;
  const preco = p.preco ?? CULTURAS[p.cultura]?.preco ?? 0;
  const receita = Number(p.area_ha) * prod * preco;
  const sugerido = receita * 0.3;
  const livre = (i: any) => Number(i.capital) - (comprometidos ?? []).filter((c) => c.investidor_id === i.id).reduce((a, c) => a + Number(c.valor_aprovado), 0);
  const motivos = (i: any) => {
    const r: string[] = [];
    if (!i.culturas.includes(p.cultura)) r.push(`não investe em ${p.cultura}`);
    if (+p.valor < +i.ticket_min) r.push(`mínimo ${brl(i.ticket_min)}`);
    if (+i.ticket_max && +p.valor > +i.ticket_max) r.push(`máximo ${brl(i.ticket_max)}`);
    if (+p.valor > livre(i)) r.push(`capital livre ${brl(livre(i))}`);
    return r;
  };
  const inv = invs?.find((i) => i.id === p.investidor_id);
  const docsUlt = DOCUMENTOS.map(([k, n]) => [k, n, (docs ?? []).find((d) => d.tipo === k)] as const);
  const editavel = ["cadastro", "analise"].includes(p.etapa);
  const H = <input type="hidden" name="pedido" value={p.id} />;

  return (
    <>
      <p><Link href="/hs">← Voltar ao painel</Link></p>
      <Aviso busca={busca} />
      <section className="caixa">
        <div className="row sp">
          <div>
            <h1>{p.perfis?.nome}</h1>
            <p className="nota">{p.fazenda} · {p.cidade}/{p.uf} · {Number(p.area_ha)} ha de {p.cultura} · {p.perfis?.documento} · {p.perfis?.telefone} · {p.perfis?.email}</p>
          </div>
          <EtapaTag etapa={p.etapa} />
        </div>
        <p>Pede <b>{brl(p.valor)}</b> para {String(p.finalidade).toLowerCase()}, em {p.prazo_meses} meses. <span className="tag ok">LGPD autorizada em {data(p.lgpd_aceite_em)}</span></p>
        {p.pendencia && <p className="msg warn">Pendência com o produtor: {p.pendencia}</p>}
      </section>

      <section className="two">
        <div>
          <h2>Documentos</h2>
          <ul className="chk">
            {docsUlt.map(([k, n, d]) => (
              <li key={k}>
                <span>{n}{d && <><br /><a href={`/arquivo?c=${encodeURIComponent(d.arquivo)}`} target="_blank" rel="noopener">Abrir arquivo</a></>}</span>
                {!d ? <span className="tag bad">Falta</span>
                  : d.status === "enviado" && p.etapa === "cadastro" ? (
                    <form action={A.avaliarDocumento} className="row">
                      {H}<input type="hidden" name="doc" value={d.id} />
                      <input name="motivo" placeholder="Motivo, se recusar" style={{ maxWidth: 180 }} />
                      <button name="decisao" value="aprovar" className="sm pri">Aprovar</button>
                      <button name="decisao" value="recusar" className="sm bad-btn">Recusar</button>
                    </form>
                  ) : <span className={`tag ${d.status === "aprovado" ? "ok" : d.status === "recusado" ? "bad" : "warn"}`}>{d.status === "aprovado" ? "Aprovado" : d.status === "recusado" ? "Recusado" : "Enviado"}</span>}
              </li>
            ))}
          </ul>
          {p.etapa === "cadastro" && (
            <form action={A.aprovarDocumentacao}>{H}<button className="pri">Aprovar documentação e analisar</button></form>
          )}
          {editavel && (
            <form action={A.pedirPendencia} className="row" style={{ marginTop: 12 }}>
              {H}<input name="texto" placeholder="Ex.: enviar foto atual da lavoura" required style={{ flex: 1 }} />
              <button className="sm">Pedir ao produtor</button>
            </form>
          )}

          <h2 style={{ marginTop: 24 }}>Análise de capacidade</h2>
          <form action={A.salvarAnalise}>
            {H}
            <fieldset disabled={!editavel} style={{ border: 0, padding: 0, margin: 0 }}>
              <div className="grid">
                <label>Produtividade ({CULTURAS[p.cultura]?.unidade || "un"}/ha)<input name="produtividade" type="number" step="0.01" defaultValue={prod} /></label>
                <label>Preço (R$ por unidade)<input name="preco" type="number" step="0.01" defaultValue={preco} /></label>
                <label>Nota de risco<select name="nota" defaultValue={p.nota ?? ""}><option value="">Sem nota</option><option>A</option><option>B</option><option>C</option></select></label>
                <label>Garantia<input name="garantia" defaultValue={p.garantia} placeholder="Ex.: CPR com penhor da safra" /></label>
              </div>
              <div className="grid" style={{ marginTop: 12 }}>
                <div><span className="nota">Receita estimada</span><div className="big">{brl(receita)}</div></div>
                <div><span className="nota">Valor sugerido (30%)</span><div className="big" style={{ color: +p.valor > sugerido ? "var(--warn)" : "var(--ok)" }}>{brl(sugerido)}</div></div>
              </div>
              <p className="nota">{+p.valor > sugerido ? "Pedido acima do sugerido: pedir garantia ou reduzir." : "Pedido dentro do sugerido."} A regra de 30% é um ponto de partida; ajuste à política de crédito da HS.</p>
              {editavel && <button className="pri">Salvar análise</button>}
            </fieldset>
          </form>
        </div>

        <div>
          {p.etapa === "analise" && (
            <>
              <h2>Enviar análise aos investidores</h2>
              {!p.nota && <p className="msg warn">Salve a análise com uma nota de risco antes de enviar.</p>}
              {invs?.length ? (
                <form action={A.enviarInvestidores}>
                  {H}
                  <ul className="chk">
                    {invs.map((i) => {
                      const m = motivos(i);
                      return (
                        <li key={i.id}>
                          <label className="ck"><input type="checkbox" name="inv" value={i.id} defaultChecked={!m.length} /> {i.nome}</label>
                          {m.length ? <span className="tag warn">{m.join(", ")}</span> : <span className="tag ok">Compatível</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <button className="pri" disabled={!p.nota}>Enviar análise aos marcados</button>
                </form>
              ) : <p className="vazio">Nenhum investidor cadastrado ainda. Os parceiros cadastram na área deles.</p>}
            </>
          )}
          {p.etapa === "oferta" && (
            <>
              <h2>Investidores avaliando</h2>
              <ul className="chk">
                {(ofertas ?? []).map((o) => (
                  <li key={o.id}><span>{invs?.find((i) => i.id === o.investidor_id)?.nome}</span>
                    <span className={`tag ${o.status === "recusado" ? "bad" : ""}`}>{o.status === "aguardando" ? "Avaliando" : o.status === "recusado" ? `Sem interesse${o.motivo ? ": " + o.motivo : ""}` : o.status}</span></li>
                ))}
              </ul>
              <form action={A.cancelarEnvio}>{H}<button className="sm">Cancelar envio e voltar para análise</button></form>
            </>
          )}
          {p.investidor_id && (
            <>
              <h2>Financiamento</h2>
              <p><b>{inv?.nome}</b> financia <b>{brl(p.valor_aprovado)}</b> a {Number(p.taxa_aa)}% ao ano em {p.prazo_aprovado} meses.</p>
              <table><tbody>
                <tr><td>Taxa HS ({Number(p.taxa_hs)}%)</td><td>{brl((+p.valor_aprovado * +p.taxa_hs) / 100)}</td></tr>
                <tr><td>Produtor recebe</td><td><b>{brl(+p.valor_aprovado * (1 - +p.taxa_hs / 100))}</b></td></tr>
                <tr><td>Produtor devolve</td><td>{brl(retorno(+p.valor_aprovado, +p.taxa_aa, p.prazo_aprovado))}{p.vencimento ? ` até ${data(p.vencimento)}` : ""}</td></tr>
              </tbody></table>
              {p.etapa === "aceito" && (
                <>
                  {p.deposito_arquivo
                    ? <p className="msg ok">O investidor enviou o comprovante: <a href={`/arquivo?c=${encodeURIComponent(p.deposito_arquivo)}`} target="_blank" rel="noopener">abrir</a>. Confira o extrato da conta vinculada antes de confirmar.</p>
                    : <p className="msg warn">Aguardando o investidor depositar e enviar o comprovante.</p>}
                  <form action={A.confirmarDeposito}>{H}<button className="gold" disabled={!p.deposito_arquivo}>Confirmar depósito na conta vinculada</button></form>
                </>
              )}
              {p.etapa === "depositado" && (
                <><p className="msg ok">Depósito confirmado em {data(p.deposito_em)}.</p>
                  <form action={A.liberarRecurso}>{H}<button className="gold">Liberar recurso ao produtor</button></form></>
              )}
              {p.etapa === "repassado" && (
                <><p className="msg ok">Recurso liberado em {data(p.repasse_em)}. Vencimento em {data(p.vencimento)}.</p>
                  <form action={A.registrarQuitacao}>{H}<button className="pri">Registrar pagamento do produtor</button></form></>
              )}
              {p.etapa === "quitado" && <p className="msg ok">Quitado em {data(p.quitado_em)}.</p>}
            </>
          )}
          <h2 style={{ marginTop: 24 }}>Histórico</h2>
          <Historico eventos={eventos ?? []} />
        </div>
      </section>
    </>
  );
}
