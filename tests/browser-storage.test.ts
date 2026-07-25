import { beforeEach, describe, expect, it } from "vitest";
import { browserStorageProvider } from "../src/providers/browser-storage.js";

const memory: Record<string, string> = {};
const stub = {
  getItem: (k: string) => memory[k] ?? null,
  setItem: (k: string, v: string) => {
    memory[k] = v;
  },
} as Storage;

describe("browserStorageProvider", () => {
  beforeEach(() => {
    for (const k of Object.keys(memory)) delete memory[k];
    globalThis.localStorage = stub;
  });

  it("reads seeded flags and configs", async () => {
    const provider = browserStorageProvider({
      flags: { alpha: true },
      configs: { color: "blue" },
    });
    await provider.initialize();

    expect(provider.isEnabledSync({ flag: "alpha" })).toBe(true);
    expect(provider.isEnabledSync({ flag: "missing", fallback: true })).toBe(
      true
    );
    expect(provider.getConfigSync({ key: "color" })).toBe("blue");
  });

  it("persists across provider instances on the same namespace", async () => {
    const first = browserStorageProvider({ flags: { alpha: true } });
    await first.initialize();

    const second = browserStorageProvider({ flags: { alpha: false } });
    await second.initialize();

    expect(second.isEnabledSync({ flag: "alpha" })).toBe(true);
  });
});
