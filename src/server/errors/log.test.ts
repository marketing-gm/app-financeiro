import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { fingerprintFor } from "./log";

describe("fingerprintFor", () => {
  it("agrupa a mesma falha mesmo com números diferentes", () => {
    expect(fingerprintFor("server", "nylo", "Error: timeout após 30 s")).toBe(
      fingerprintFor("server", "nylo", "Error: timeout após 45 s")
    );
  });

  it("separa lugares e origens diferentes", () => {
    const base = fingerprintFor("server", "nylo", "Error: x");
    expect(fingerprintFor("server", "cron:daily", "Error: x")).not.toBe(base);
    expect(fingerprintFor("browser", "nylo", "Error: x")).not.toBe(base);
  });

  it("separa mensagens diferentes", () => {
    expect(fingerprintFor("server", "a", "Error: x")).not.toBe(
      fingerprintFor("server", "a", "Error: y")
    );
  });
});
