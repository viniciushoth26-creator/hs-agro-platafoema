export const brl = (v: number | string | null | undefined) =>
  "R$ " + Math.round(Number(v || 0)).toLocaleString("pt-BR");

export const data = (iso: string | null | undefined) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

export const CULTURAS: Record<string, { prod: number; preco: number; unidade: string }> = {
  Soja: { prod: 60, preco: 120, unidade: "sc" },
  Milho: { prod: 100, preco: 55, unidade: "sc" },
  Café: { prod: 30, preco: 1100, unidade: "sc" },
  Algodão: { prod: 280, preco: 140, unidade: "@" },
  Trigo: { prod: 50, preco: 75, unidade: "sc" },
  Feijão: { prod: 40, preco: 250, unidade: "sc" },
  Pecuária: { prod: 0, preco: 0, unidade: "" },
  Leite: { prod: 0, preco: 0, unidade: "" },
};

export const DOCUMENTOS: [string, string][] = [
  ["car", "CAR (Cadastro Ambiental Rural)"],
  ["matricula", "Matrícula ou contrato de arrendamento"],
  ["producao", "Comprovante de produção da última safra"],
  ["identidade", "Documento pessoal ou contrato social"],
];

export const ETAPAS: Record<string, { nome: string; tom: "" | "ok" | "warn" | "bad" }> = {
  cadastro: { nome: "Cadastro e documentos", tom: "warn" },
  analise: { nome: "Análise HS", tom: "" },
  oferta: { nome: "Com investidores", tom: "" },
  aceito: { nome: "Aguardando depósito", tom: "warn" },
  depositado: { nome: "Pronto para repasse", tom: "ok" },
  repassado: { nome: "Recurso liberado", tom: "ok" },
  quitado: { nome: "Quitado", tom: "ok" },
  cancelado: { nome: "Cancelado", tom: "bad" },
};

export const PASSOS = ["Cadastro", "Análise", "Investidores", "Depósito", "Recurso liberado", "Quitado"];
export const passoDe = (etapa: string) =>
  ({ cadastro: 0, analise: 1, oferta: 2, aceito: 3, depositado: 3, repassado: 4, quitado: 5 } as Record<string, number>)[etapa] ?? 0;

export const retorno = (valor: number, taxa: number, prazo: number) => valor * (1 + (taxa / 100) * (prazo / 12));

export const nomeArquivo = (s: string) => s.normalize("NFD").replace(/[^\w.-]+/g, "_").slice(-80);
