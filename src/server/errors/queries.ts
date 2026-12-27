import { cache } from "react";

import { createClient, getSessionUser } from "@/lib/supabase/server";

export type ErrorItem = {
  id: string;
  source: "server" | "browser";
  location: string;
  message: string;
  stack: string | null;
  path: string | null;
  digest: string | null;
  occurrences: number;
  lastSeenAt: string;
};

export type ErrorPanel = { openCount: number; items: ErrorItem[] };

// Só o administrador da plataforma recebe o painel; para todos os outros (e em
// qualquer falha de leitura) a resposta é nula e o sininho nem aparece. A
// proteção real é a RLS do banco: este teste só evita uma consulta à toa.
export const getErrorPanel = cache(async (): Promise<ErrorPanel | null> => {
  const user = await getSessionUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_platform_admin");
  if (adminError || isAdmin !== true) return null;

  const { data, count, error } = await supabase
    .from("error_events")
    .select(
      "id, source, location, message, stack, path, digest, occurrences, last_seen_at",
      { count: "exact" }
    )
    .is("resolved_at", null)
    .order("last_seen_at", { ascending: false })
    .limit(30);
  if (error) return null;

  return {
    openCount: count ?? data?.length ?? 0,
    items: (data ?? []).map((row) => ({
      id: row.id as string,
      source: row.source as "server" | "browser",
      location: row.location as string,
      message: row.message as string,
      stack: (row.stack as string | null) ?? null,
      path: (row.path as string | null) ?? null,
      digest: (row.digest as string | null) ?? null,
      occurrences: row.occurrences as number,
      lastSeenAt: row.last_seen_at as string,
    })),
  };
});
