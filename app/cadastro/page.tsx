import Link from "next/link";
import FormAuth from "@/components/FormAuth";
import { cadastrar } from "../acoes-auth";

export default function Cadastro() {
  return (
    <section className="caixa estreita">
      <h1>Criar conta</h1>
      <p className="nota">
        Produtor: crie sua conta e faça o pedido. Investidor: use o mesmo e-mail que o parceiro cadastrou para você,
        e sua conta já abre na área do investidor.
      </p>
      <FormAuth
        acao={cadastrar}
        botao="Criar conta"
        campos={[
          { nome: "nome", rotulo: "Nome completo ou razão social", auto: "name" },
          { nome: "documento", rotulo: "CPF ou CNPJ" },
          { nome: "telefone", rotulo: "WhatsApp", tipo: "tel", auto: "tel" },
          { nome: "email", rotulo: "E-mail", tipo: "email", auto: "email" },
          { nome: "senha", rotulo: "Senha (mínimo 8 caracteres)", tipo: "password", auto: "new-password" },
        ]}
      />
      <p className="nota">Já tem conta? <Link href="/entrar">Entrar</Link></p>
    </section>
  );
}
