import "server-only";

import { createHash } from "node:crypto";

import { createServiceClient } from "@/lib/supabase/service";
import { cleanPath, redactText } from "@/lib/redact";

export type ErrorSource = "server" | "browser";

export type ErrorInput = {
  source: ErrorSource;
  /** Onde aconteceu, em poucas palavras (ex.: "nylo", "render:/despesas"). */
  location: string;
  error: unknown;
  path?: string | null;
  digest?: string | null;
};

/**
 * Mesma falha = mesma impressão digital, mesmo que traga números ou ids
 * diferentes na mensagem. Assim o painel mostra "12 vezes", não 12 linhas.
 */
export function fingerprintFor(
  source: ErrorSource,
  location: string,
  message: string
): string {
  const normalized = message
    .split("\n")[0]
    .replace(/\[[^\]]*\]/g, "#")
    .replace(/\d+/g, "#")
    .trim()
    .toLowerCase();
  return createHash("sha256")
    .update(`${source}|${location}|${normalized}`)
    .digest("hex")
    .slice(0, 40);
}

function describe(error: unknown): { message: string; stack: string | null } {
  if (error instanceof Error) {
    return {
      message: redactText(`${error.name}: ${error.message}`),
      stack: error.stack ? redactText(error.stack, 4000) : null,
    };
  }
  return {
    message: redactText(
      typeof error === "string" ? error : "Erro desconhecido"
    ),
    stack: null,
  };
}

/**
 * Grava um erro no painel. NUNCA lança: um defeito no registro de erros não
 * pode derrubar quem o chamou nem esconder o erro original (que continua no
 * log da Vercel).
 */
export async function logError(input: ErrorInput): Promise<void> {
  try {
    const supabase = createServiceClient();
    if (!supabase) return;
    const { message, stack } = describe(input.error);
    const location = redactText(input.location, 200);
    const { error } = await supabase.rpc("log_error", {
      p_fingerprint: fingerprintFor(input.source, location, message),
      p_source: input.source,
      p_location: location,
      p_message: message,
      p_stack: stack,
      p_path: cleanPath(input.path),
      p_digest: input.digest ? redactText(input.digest, 100) : null,
    });
    if (error)
      console.error("[erros] não foi possível registrar:", error.message);
  } catch (failure) {
    console.error("[erros] não foi possível registrar:", failure);
  }
}

/** Atalho para erros que o código tratou e por isso não chegariam sozinhos. */
export function reportError(error: unknown, location: string): Promise<void> {
  return logError({ source: "server", location, error });
}
