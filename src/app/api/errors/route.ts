import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUser } from "@/lib/supabase/server";
import { logError } from "@/server/errors/log";

export const runtime = "nodejs";

// Recebe erros que aconteceram no navegador da pessoa (tela que quebrou,
// falha fora do React). Só aceita quem está logado, JSON pequeno e poucas
// chamadas por minuto: o painel não pode ser inundado por ninguém.
const bodySchema = z.object({
  message: z.string().min(1).max(500),
  stack: z.string().max(4000).optional(),
  path: z.string().max(300).optional(),
});

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const recent = new Map<string, number[]>();

function allowed(userId: string): boolean {
  const now = Date.now();
  const hits = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(userId, hits);
    return false;
  }
  hits.push(now);
  recent.set(userId, hits);
  if (recent.size > 1000) recent.clear();
  return true;
}

export async function POST(request: Request) {
  // Um formulário de outro site não consegue enviar este tipo de conteúdo
  // sem permissão prévia do navegador (proteção contra envio forjado).
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return new NextResponse(null, { status: 415 });
  }

  const user = await getSessionUser();
  if (!user) return new NextResponse(null, { status: 401 });
  if (!allowed(user.id)) return new NextResponse(null, { status: 429 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const error = new Error(parsed.data.message);
  error.name = "BrowserError";
  error.stack = parsed.data.stack;
  await logError({
    source: "browser",
    location: "navegador",
    error,
    path: parsed.data.path,
  });
  return new NextResponse(null, { status: 204 });
}
