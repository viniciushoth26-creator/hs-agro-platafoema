# Plataforma HS Agro

Conecta produtores rurais a investidores. O produtor se cadastra e envia documentos, a equipe HS aprova e analisa,
o parceiro cadastra investidores, o investidor escolhe financiar e deposita na conta vinculada, e a HS libera o
recurso ao produtor e acompanha até a quitação.

Tecnologia: Next.js 16 (site), Supabase (login, banco Postgres e arquivos), Vercel (hospedagem).

## Perfis

| Perfil | Como entra | O que faz |
| --- | --- | --- |
| Produtor | Cria a conta no site | Faz o pedido, envia documentos, acompanha |
| Parceiro | Cria a conta; a HS define o perfil em Usuários | Cadastra investidores e empresas |
| Investidor | Cria a conta com o mesmo e-mail que o parceiro cadastrou | Analisa, aceita, deposita, acompanha a carteira |
| Equipe HS | Cria a conta; outra pessoa da HS define o perfil | Aprova documentos, analisa, envia, confirma depósito, libera, registra quitação |

Toda mudança de etapa passa por funções no banco que conferem o perfil e a etapa atual
(`supabase/migrations/0001_inicial.sql`). As regras de acesso por linha (RLS) garantem que cada um vê só o que é seu.

## Colocar no ar (uns 30 minutos)

1. **Supabase**: em [supabase.com](https://supabase.com), crie um projeto (região São Paulo).
   - Abra *SQL Editor*, cole todo o conteúdo de `supabase/migrations/0001_inicial.sql` e clique em *Run*.
   - Em *Project Settings > API*, copie a *Project URL* e a chave *anon public*.
   - Em *Authentication > URL Configuration*, coloque o endereço do site em *Site URL* (ex.: `https://www.seudominio.com.br`)
     e adicione `https://www.seudominio.com.br/auth/confirmar` em *Redirect URLs*.
2. **Vercel**: em [vercel.com](https://vercel.com), entre com o GitHub e importe o repositório `hs-agro-platafoema`.
   Em *Environment Variables*, cadastre as variáveis do arquivo `.env.example`. Clique em *Deploy*.
3. **Domínio**: registre o domínio no [Registro.br](https://registro.br). Na Vercel, em *Settings > Domains*,
   adicione o domínio e copie os registros DNS que ela mostrar para o painel do Registro.br.
4. **Primeiro usuário da HS**: crie sua conta no site. No Supabase, em *SQL Editor*, rode:
   ```sql
   update public.perfis set papel = 'hs' where email = 'seu-email@dominio.com';
   ```
   A partir daí, os outros perfis são definidos no próprio site, em *Usuários e perfis*.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # e preencha com os dados do Supabase
npm run dev
```

## Antes de operar com dinheiro real

- O depósito do investidor precisa cair em **conta vinculada (escrow) de instituição autorizada pelo Banco Central**,
  nunca em conta própria da HS. Preencha `NEXT_PUBLIC_CONTA_VINCULADA` com os dados dessa conta.
- Contrato com a instituição parceira, contrato com investidores e produtores, e parecer jurídico sobre o modelo
  (correspondente, CPR registrada ou plataforma de empréstimo entre pessoas).
- Verificação de identidade (KYC) dos investidores e prevenção à lavagem de dinheiro.
- Revisar a política de crédito: a regra de 30% da receita estimada é só um ponto de partida.

## Próximos passos sugeridos

- Avisos por e-mail e WhatsApp a cada mudança de etapa.
- Integração com a API da instituição da conta vinculada para confirmar depósitos e fazer o repasse automaticamente.
- Divisão de uma operação entre vários investidores.
