import Link from "next/link";
import { exigir } from "@/lib/supabase";
import { brl, data, CULTURAS, DOCUMENTOS, retorno } from "@/lib/formato";
import { EtapaTag, Passos, Historico, Aviso } from "@/components/ui";
import { criarPedido, enviarDocumento } from "./acoes";

type Busca = { pedido?: string; novo?: string; msg?: string; erro?: string };

export default async function Produtor({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const { sb, perfil } = await exigir("produtor");
  const { data: pedidos } = await sb.from("pedidos").select("*").order("criado_em", { ascending: false });
  const lista = pedidos ?? [];
  const atual = lista.find((p) => p.id === busca.pedido) ?? (busca.novo ? null : lista[0]);

  return (
    <>
      <div className="row sp">
        <div><h1>Olá, {perfil.nome.split(" ")[0] || "produtor"}</h1><p className="nota">Acompanhe seus pedidos de recurso.</p></div>
        <Link href="/produtor?novo=1" className="btn pri">Novo pedido</Link>
      </div>
      <Aviso busca={busca} />
      {lista.length > 1 && (
        <div className="row" style={{ margin: "12px 0" }}>
          {lista.map((p) => (
            <Link key={p.id} href={`/produtor?pedido=${p.id}`} className={`btn sm ${atual?.id === p.id ? "gold" : ""}`}>
              {p.fazenda} · {brl(p.valor)}
            </Link>
          ))}
        </div>
      )}
      {atual ? <MeuPedido sb={sb} p={atual} /> : <NovoPedido />}
    </>
  );
}

async function MeuPedido({ sb, p }: { sb: Awaited<ReturnType<typeof exigir>>["sb"]; p: any }) {
  const [{ data: docs }, { data: eventos }] = await Promise.all([
    sb.from("documentos").select("*").eq("pedido_id", p.id).order("criado_em", { ascending: false }),
    sb.from("eventos").select("*").eq("pedido_id", p.id).order("criado_em", { ascending: false }),
  ]);
  const liquido = Number(p.valor_aprovado ?? 0) * (1 - Number(p.taxa_hs) / 100);
  return (
    <>
      <section className="caixa" style={{ marginTop: 16 }}>
        <div className="row sp">
          <div><h2>{p.fazenda}</h2><p className="nota">{p.cidade}/{p.uf} · {Number(p.area_ha)} ha de {p.cultura}</p></div>
          <EtapaTag etapa={p.etapa} />
        </div>
        <p>Pedido: <b>{brl(p.valor)}</b> para {String(p.finalidade).toLowerCase()}, em {p.prazo_meses} meses.</p>
        <Passos etapa={p.etapa} />
        {p.pendencia && <p className="msg warn">Pendência: {p.pendencia}</p>}
        {["aceito", "depositado"].includes(p.etapa) && (
          <p className="msg ok">Um investidor aceitou financiar {brl(p.valor_aprovado)} a {Number(p.taxa_aa)}% ao ano em {p.prazo_aprovado} meses. O recurso é liberado assim que o depósito for confirmado.</p>
        )}
        {p.etapa === "repassado" && (
          <p className="msg ok">Recurso liberado em {data(p.repasse_em)}: {brl(liquido)} (já descontada a taxa HS de {Number(p.taxa_hs)}%). Você devolve {brl(retorno(Number(p.valor_aprovado), Number(p.taxa_aa), p.prazo_aprovado))} até {data(p.vencimento)}.</p>
        )}
        {p.etapa === "quitado" && <p className="msg ok">Operação quitada. Você já pode pedir o recurso da próxima safra.</p>}
      </section>
      <section className="two">
        <div>
          <h3>Documentos</h3>
          <ul className="chk">
            {DOCUMENTOS.map(([k, nome]) => {
              const d = (docs ?? []).find((x) => x.tipo === k);
              const pode = p.etapa === "cadastro" && (!d || d.status === "recusado");
              return (
                <li key={k}>
                  <span>
                    {nome}
                    {d?.status === "recusado" && d.motivo && <><br /><span className="nota">Recusado: {d.motivo}</span></>}
                  </span>
                  {d && !pode ? (
                    <span className={`tag ${d.status === "aprovado" ? "ok" : "warn"}`}>{d.status === "aprovado" ? "Aprovado" : "Aguardando HS"}</span>
                  ) : pode ? (
                    <form action={enviarDocumento} className="row">
                      <input type="hidden" name="pedido" value={p.id} />
                      <input type="hidden" name="tipo" value={k} />
                      <input type="file" name="arquivo" accept="image/*,.pdf" required style={{ maxWidth: 230 }} />
                      <button className="sm pri">Enviar</button>
                    </form>
                  ) : <span className="tag">—</span>}
                </li>
              );
            })}
          </ul>
          <p className="nota">Fotos do celular ou PDF, até 10 MB cada.</p>
        </div>
        <div><h3>Histórico</h3><Historico eventos={eventos ?? []} /></div>
      </section>
    </>
  );
}

function NovoPedido() {
  return (
    <form action={criarPedido} className="caixa" style={{ marginTop: 16 }}>
      <h2>Pedido de recurso</h2>
      <p className="nota">Leva uns 5 minutos. Depois você envia os documentos.</p>
      <div className="grid">
        <label>Nome da fazenda<input name="fazenda" required /></label>
        <label>Município<input name="cidade" required /></label>
        <label>UF<input name="uf" maxLength={2} required /></label>
        <label>Área plantada (ha)<input name="area" type="number" min="1" step="0.01" required /></label>
        <label>Cultura principal<select name="cultura">{Object.keys(CULTURAS).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Quanto precisa (R$)<input name="valor" type="number" min="1000" step="1000" required /></label>
        <label>Para quê<select name="finalidade">
          {["Custeio da safra", "Compra de insumos", "Máquinas e equipamentos", "Investimento em irrigação", "Outro investimento"].map((x) => <option key={x}>{x}</option>)}
        </select></label>
        <label>Prazo (meses)<input name="prazo" type="number" min="1" max="120" defaultValue={12} required /></label>
      </div>
      <label className="ck" style={{ alignItems: "flex-start", margin: "16px 0" }}>
        <input type="checkbox" name="lgpd" required />
        Autorizo a HS a consultar meus dados de crédito e a enviar minha análise aos investidores escolhidos para este pedido.
      </label>
      <p className="nota">A HS não cobra nada antes da liberação e não garante aprovação.</p>
      <button className="pri">Enviar pedido</button>
    </form>
  );
}
