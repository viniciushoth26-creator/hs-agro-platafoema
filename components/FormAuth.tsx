"use client";
import { useActionState } from "react";
import type { Estado } from "@/app/acoes-auth";

type Campo = { nome: string; rotulo: string; tipo?: string; auto?: string };

export default function FormAuth({ acao, campos, botao }: {
  acao: (e: Estado, f: FormData) => Promise<Estado>;
  campos: Campo[];
  botao: string;
}) {
  const [estado, enviar, ocupado] = useActionState(acao, undefined);
  return (
    <form action={enviar} className="stack-form">
      {campos.map((c) => (
        <label key={c.nome}>
          {c.rotulo}
          <input name={c.nome} type={c.tipo ?? "text"} autoComplete={c.auto} required />
        </label>
      ))}
      {estado?.erro && <p className="msg bad">{estado.erro}</p>}
      {estado?.ok && <p className="msg ok">{estado.ok}</p>}
      <button className="pri" disabled={ocupado}>{ocupado ? "Aguarde…" : botao}</button>
    </form>
  );
}
