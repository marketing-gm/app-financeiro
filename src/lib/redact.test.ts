import { describe, expect, it } from "vitest";

import { cleanPath, redactText } from "./redact";

describe("redactText", () => {
  it("remove e-mails, números longos, ids e tokens", () => {
    const text =
      "falha com ana@exemplo.com.br, cpf 123.456.789-09, Bearer abc.def-123, eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.assinatura, conta 3f2b8c1e-1a2b-4c3d-8e4f-5a6b7c8d9e0f";
    const out = redactText(text);
    expect(out).not.toContain("ana@exemplo.com.br");
    expect(out).not.toContain("123.456.789-09");
    expect(out).not.toContain("abc.def-123");
    expect(out).not.toContain("eyJhbGci");
    expect(out).not.toContain("3f2b8c1e");
    expect(out).toContain("[e-mail]");
  });

  it("preserva mensagens técnicas curtas", () => {
    expect(redactText("Cannot read properties of undefined")).toBe(
      "Cannot read properties of undefined"
    );
  });

  it("limita o tamanho", () => {
    expect(redactText("a".repeat(5000), 100)).toHaveLength(100);
  });
});

describe("cleanPath", () => {
  it("tira busca e âncora", () => {
    expect(cleanPath("/despesas?valor=1500&x=1#topo")).toBe("/despesas");
  });
  it("aceita vazio", () => {
    expect(cleanPath(undefined)).toBeNull();
    expect(cleanPath("")).toBeNull();
  });
});
