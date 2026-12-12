import { redirect } from "next/navigation";
import { usuarioAtual, inicioDo } from "@/lib/supabase";

export default async function Painel() {
  const { perfil } = await usuarioAtual();
  redirect(perfil ? inicioDo(perfil.papel) : "/entrar");
}
