import { exigir } from "@/lib/supabase";
import { brl, CULTURAS } from "@/lib/formato";
import { Aviso } from "@/components/ui";
import { cadastrarInvestidor, alternarInvestidor } from "./acoes";

export default async function Parceiro({ searchParams }: { searchParams: Promise<{ msg?: string; erro?: string }> }) {
  const busca = await searchParams;
  const { sb } = await exigir("parceiro");
  const [{ data: invs }, { data: ofertas }] = await Promise.all([
    sb.from("investidores").select("*").order("criado_em", { ascending: false }),
    sb.from("ofertas").select("investidor_id,status,valor"),
  ]);
  const lista = invs ?? [];
  const of = ofertas ?? [];
  const comprometido = (id: string) => of.filter((o) => o.investidor_id === id && o.status === "aceito").reduce((a, o) => a + Number(o.valor), 0);
  return (
    <>
      <h1>Investidores e empresas</h1>
      <p className="nota">Cadastre quem quer financiar operações do agro. Cada investidor recebe as análises compatíveis com o perfil dele.</p>
      <Aviso busca={busca} />
      <div className="kpis">
        <div className="kpi"><b>{lista.length}</b><span>investidores cadastrados</span></div>
        <div className="kpi"><b>{brl(lista.reduce((a, i) => a + Number(i.capital), 0))}</b><span>capital declarado</span></div>
        <div className="kpi"><b>{brl(lista.reduce((a, i) => a + comprometido(i.id), 0))}</b><span>já comprometido</span></div>
        <div className="kpi"><b>{of.filter((o) => o.status === "aguardando").length}</b><span>análises abertas agora</span></div>
      </div>
      <section className="two">
        <form action={cadastrarInvestidor} className="caixa">
          <h2>Cadastrar investidor</h2>
          <div className="grid">
            <label>Nome ou empresa<input name="nome" required /></label>
            <label>Tipo<select name="tipo">{["Empresa", "Pessoa física", "Fundo ou Fiagro", "Trading ou cerealista", "Revenda de insumos"].map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>CPF ou CNPJ<input name="documento" required /></label>
            <label>E-mail (login dele)<input name="email" type="email" required /></label>
            <label>WhatsApp<input name="telefone" type="tel" /></label>
            <label>Capital disponível (R$)<input name="capital" type="number" min="1000" step="1000" required /></label>
            <label>Ticket mínimo (R$)<input name="min" type="number" min="0" step="1000" defaultValue={50000} /></label>
            <label>Ticket máximo (R$)<input name="max" type="number" min="0" step="1000" defaultValue={500000} /></label>
            <label>Taxa mínima (% ao ano)<input name="taxa" type="number" step="0.1" defaultValue={12} /></label>
          </div>
          <p className="nota" style={{ marginTop: 14 }}>Culturas de interesse</p>
          <div className="row">{Object.keys(CULTURAS).map((c) => <label key={c} className="ck"><input type="checkbox" name="culturas" value={c} defaultChecked={["Soja", "Milho"].includes(c)} /> {c}</label>)}</div>
          <button className="pri" style={{ marginTop: 16 }}>Cadastrar investidor</button>
        </form>
        <div>
          <h2>Seus investidores</h2>
          {lista.length ? (
            <div className="scroll"><table>
              <thead><tr><th>Investidor</th><th>Interesse</th><th>Capital livre</th><th></th></tr></thead>
              <tbody>{lista.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.nome}</b><br /><span className="nota">{i.tipo} · {i.email}{i.usuario_id ? " · conta ativa" : " · sem conta ainda"}</span></td>
                  <td>{i.culturas.join(", ")}<br /><span className="nota">{brl(i.ticket_min)} a {brl(i.ticket_max)}</span></td>
                  <td>{brl(Number(i.capital) - comprometido(i.id))}<br /><span className="nota">de {brl(i.capital)}</span></td>
                  <td><form action={alternarInvestidor}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="ativo" value={i.ativo ? "0" : "1"} /><button className="sm">{i.ativo ? "Pausar" : "Reativar"}</button></form></td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <p className="vazio">Nenhum investidor ainda.</p>}
        </div>
      </section>
    </>
  );
}
