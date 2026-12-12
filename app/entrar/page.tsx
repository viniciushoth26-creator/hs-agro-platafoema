import Link from "next/link";
import FormAuth from "@/components/FormAuth";
import { entrar } from "../acoes-auth";

export default function Entrar() {
  return (
    <section className="caixa estreita">
      <h1>Entrar</h1>
      <FormAuth
        acao={entrar}
        botao="Entrar"
        campos={[
          { nome: "email", rotulo: "E-mail", tipo: "email", auto: "email" },
          { nome: "senha", rotulo: "Senha", tipo: "password", auto: "current-password" },
        ]}
      />
      <p className="nota">Ainda não tem conta? <Link href="/cadastro">Criar conta</Link></p>
    </section>
  );
}
