import { ETAPAS, PASSOS, passoDe, data } from "@/lib/formato";

export function EtapaTag({ etapa }: { etapa: string }) {
  const e = ETAPAS[etapa] ?? { nome: etapa, tom: "" };
  return <span className={`tag ${e.tom}`}>{e.nome}</span>;
}

export function Passos({ etapa }: { etapa: string }) {
  const n = passoDe(etapa);
  return (
    <div className="steps">
      {PASSOS.map((s, i) => (
        <div key={s} className={i < n || etapa === "quitado" ? "done" : i === n ? "now" : ""}>{s}</div>
      ))}
    </div>
  );
}

export function Historico({ eventos }: { eventos: { id: number; texto: string; criado_em: string }[] }) {
  if (!eventos.length) return <p className="vazio">Sem registros.</p>;
  return (
    <ol className="hist">
      {eventos.map((e) => <li key={e.id}>{data(e.criado_em)}: {e.texto}</li>)}
    </ol>
  );
}

export function Aviso({ busca }: { busca: { msg?: string; erro?: string } }) {
  return (
    <>
      {busca.msg && <p className="msg ok" role="status">{busca.msg}</p>}
      {busca.erro && <p className="msg bad" role="alert">{busca.erro}</p>}
    </>
  );
}
