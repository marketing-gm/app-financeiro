"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

type ActionResult = { error: string } | { success: true };

const GENERIC_ERROR = "Não foi possível atualizar agora. Tente novamente.";

// A RLS decide: quem não é administrador da plataforma não altera nenhuma
// linha (0 linhas afetadas), mesmo chamando esta ação diretamente.
export async function resolveError(id: unknown): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: GENERIC_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("error_events")
    .update({ resolved_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .is("resolved_at", null);
  if (error) return { error: GENERIC_ERROR };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function resolveAllErrors(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("error_events")
    .update({ resolved_at: new Date().toISOString() })
    .is("resolved_at", null);
  if (error) return { error: GENERIC_ERROR };

  revalidatePath("/", "layout");
  return { success: true };
}
