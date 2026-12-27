/**
 * Limpeza de texto de erro antes de guardar. Este é um sistema financeiro:
 * mensagens de erro podem citar um valor digitado (um e-mail inválido, um CPF,
 * um valor em reais), então tudo que parece dado pessoal ou segredo sai.
 */

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const LONG_NUMBER = /\d[\d.,\s-]{6,}\d/g;
const BEARER = /\b(Bearer|Basic)\s+[\w.~+/=-]+/gi;
const TOKEN =
  /\b(eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]*|sk-[\w-]{10,}|sb_[\w-]{10,})/g;
const UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

export function redactText(text: string, maxLength = 1000): string {
  return text
    .replace(BEARER, "$1 [removido]")
    .replace(TOKEN, "[removido]")
    .replace(EMAIL, "[e-mail]")
    .replace(UUID, "[id]")
    .replace(LONG_NUMBER, "[número]")
    .slice(0, maxLength);
}

/** Caminho da página sem parâmetros de busca nem âncora. */
export function cleanPath(path: string | undefined | null): string | null {
  if (!path) return null;
  return redactText(path.split("?")[0].split("#")[0], 300);
}
