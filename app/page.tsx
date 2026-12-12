import Link from "next/link";
import { redirect } from "next/navigation";
import { usuarioAtual, inicioDo } from "@/lib/supabase";

export default async function Inicio() {
  const { perfil } = await usuarioAtual();
  if (perfil) redirect(inicioDo(perfil.papel));
  return (
    <>
      <section className="hero">
        <div>
          <h1>Recurso para a sua safra, com investidores que acreditam no agro</h1>
          <p>Cadastre sua fazenda, envie os documentos pelo celular e acompanhe o pedido até o dinheiro chegar.</p>
          <div className="row">
            <Link href="/cadastro" className="btn gold">Quero pedir recurso</Link>
            <Link href="/entrar" className="btn claro">Já tenho conta</Link>
          </div>
        </div>
        <svg viewBox="0 0 520 260" role="img" aria-label="Lavoura ao sol">
          <circle cx="420" cy="70" r="34" fill="#e3a81b" />
          <path d="M0 160 Q130 120 260 150 T520 130 V260 H0Z" fill="#3c7d45" />
          <path d="M0 190 Q160 150 320 180 T520 170 V260 H0Z" fill="#c9a23a" />
          <g stroke="#a8812a" strokeWidth="3" fill="none"><path d="M40 260 Q200 190 520 190" /><path d="M140 260 Q280 205 520 210" /><path d="M260 260 Q360 225 520 232" /></g>
          <path d="M0 225 Q120 205 240 228 T520 232 V260 H0Z" fill="#6b4426" />
        </svg>
      </section>
      <ol className="flow">
        <li>Você se cadastra e envia os documentos</li>
        <li>A HS confere e analisa sua operação</li>
        <li>Investidores do seu perfil recebem a análise</li>
        <li>O investidor deposita na conta vinculada</li>
        <li>A HS libera o recurso para você</li>
      </ol>
      <p className="nota">A HS não cobra nada antes da liberação e não garante aprovação. Quem decide financiar é o investidor.</p>
    </>
  );
}
