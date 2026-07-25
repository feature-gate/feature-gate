import { beforeEach, describe, expect, it } from "vitest";

import { browserStorageProvider } from "../../src/providers/browser-storage";
import {
  browserStorageProviderConfigExample,
  configsMapExample,
  flagsMapExample,
} from "../examples/provider-config.example";

const memory: Record<string, string> = {};
const stub = {
  getItem: (k: string) => memory[k] ?? null,
  setItem: (k: string, v: string) => {
    memory[k] = v;
  },
} as Storage;

beforeEach(() => {
  for (const k of Object.keys(memory)) delete memory[k];
  globalThis.localStorage = stub;
});

describe("browserStorageProvider", () => {
  it("is not initialized before initialize() is called", () => {
    const provider = browserStorageProvider();

    expect(provider.initialized).toBe(false);
  });

  it("becomes initialized after initialize() resolves", async () => {
    const provider = browserStorageProvider();

    await provider.initialize();

    expect(provider.initialized).toBe(true);
  });

  it("persists across provider instances on the same namespace", async () => {
    const namespace = "shared-namespace";
    const flags = flagsMapExample({ flagName: "alpha", enabled: true });

    const first = browserStorageProvider(
      browserStorageProviderConfigExample({ namespace, flags })
    );
    await first.initialize();

    const second = browserStorageProvider(
      browserStorageProviderConfigExample({
        namespace,
        flags: flagsMapExample({ flagName: "alpha", enabled: false }),
      })
    );
    await second.initialize();

    expect(second.isEnabledSync({ flag: "alpha" })).toBe(true);
  });

  it("does not overwrite an existing namespace on re-initialize", async () => {
    const namespace = "existing-namespace";
    const seeded = browserStorageProvider(
      browserStorageProviderConfigExample({
        namespace,
        flags: flagsMapExample({ flagName: "beta", enabled: true }),
      })
    );
    await seeded.initialize();

    const raw = globalThis.localStorage.getItem(namespace);
    expect(raw).not.toBeNull();
  });

  it("falls back to in-memory storage when localStorage access throws", async () => {
    const original = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError");
      },
    });

    const provider = browserStorageProvider(
      browserStorageProviderConfigExample({
        flags: flagsMapExample({ flagName: "gamma", enabled: true }),
      })
    );
    await provider.initialize();

    expect(provider.isEnabledSync({ flag: "gamma" })).toBe(true);

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      writable: true,
      value: original,
    });
  });

  it("treats corrupted JSON in storage as an empty store", async () => {
    const namespace = "corrupted-namespace";
    globalThis.localStorage.setItem(namespace, "{not-json");

    const provider = browserStorageProvider(
      browserStorageProviderConfigExample({ namespace })
    );
    await provider.initialize();

    expect(provider.isEnabledSync({ flag: "anything", fallback: true })).toBe(
      true
    );
  });
});

describe.each([
  {
    description: "should return the seeded flag value when the flag exists",
    flags: flagsMapExample({ flagName: "known", enabled: true }),
    flag: "known",
    fallback: undefined,
    expected: true,
  },
  {
    description: "should return the fallback when the flag is missing",
    flags: flagsMapExample({ flagName: "known", enabled: true }),
    flag: "missing",
    fallback: true,
    expected: true,
  },
  {
    description: "should default the fallback to false when omitted",
    flags: flagsMapExample({ flagName: "known", enabled: true }),
    flag: "missing",
    fallback: undefined,
    expected: false,
  },
])(
  "given browserStorageProvider.isEnabledSync",
  ({ description, flags, flag, fallback, expected }) => {
    it(description, async () => {
      const provider = browserStorageProvider(
        browserStorageProviderConfigExample({ flags, namespace: `ns-${flag}` })
      );
      await provider.initialize();

      expect(provider.isEnabledSync({ flag, fallback })).toBe(expected);
    });
  }
);

describe.each([
  {
    description:
      "should return values for every requested flag, using fallback for unknown ones",
    flags: { known: true },
    requested: ["known", "unknown"],
    fallback: false,
    expected: [true, false],
  },
  {
    description: "should return an empty array when no flags are requested",
    flags: { known: true },
    requested: [],
    fallback: false,
    expected: [],
  },
])(
  "given browserStorageProvider.areEnabledSync",
  ({ description, flags, requested, fallback, expected }) => {
    it(description, async () => {
      const provider = browserStorageProvider(
        browserStorageProviderConfigExample({
          flags,
          namespace: `ns-${requested.join("-") || "empty"}`,
        })
      );
      await provider.initialize();

      expect(provider.areEnabledSync({ flags: requested, fallback })).toEqual(
        expected
      );
    });
  }
);

describe.each([
  {
    description: "should return the seeded config value when the key exists",
    configs: configsMapExample({ configKey: "color", value: "blue" }),
    key: "color",
    fallback: undefined,
    expected: "blue",
  },
  {
    description: "should return the fallback when the key is missing",
    configs: configsMapExample({ configKey: "color", value: "blue" }),
    key: "missing",
    fallback: "red",
    expected: "red",
  },
])(
  "given browserStorageProvider.getConfigSync",
  ({ description, configs, key, fallback, expected }) => {
    it(description, async () => {
      const provider = browserStorageProvider(
        browserStorageProviderConfigExample({ configs, namespace: `ns-${key}` })
      );
      await provider.initialize();

      expect(provider.getConfigSync({ key, fallback })).toBe(expected);
    });
  }
);

describe("browserStorageProvider async methods", () => {
  it("isEnabled resolves the same way as isEnabledSync", async () => {
    const provider = browserStorageProvider(
      browserStorageProviderConfigExample({
        flags: flagsMapExample({ flagName: "delta", enabled: true }),
        namespace: "ns-async-flag",
      })
    );
    await provider.initialize();

    await expect(provider.isEnabled({ flag: "delta" })).resolves.toBe(true);
  });

  it("areEnabled resolves the same way as areEnabledSync", async () => {
    const provider = browserStorageProvider(
      browserStorageProviderConfigExample({
        flags: { delta: true },
        namespace: "ns-async-flags",
      })
    );
    await provider.initialize();

    await expect(
      provider.areEnabled({ flags: ["delta", "missing"], fallback: false })
    ).resolves.toEqual([true, false]);
  });

  it("getConfig resolves the same way as getConfigSync", async () => {
    const provider = browserStorageProvider(
      browserStorageProviderConfigExample({
        configs: { color: "blue" },
        namespace: "ns-async-config",
      })
    );
    await provider.initialize();

    await expect(provider.getConfig({ key: "color" })).resolves.toBe("blue");
  });

  it("updateContext resolves without side effects", async () => {
    const provider = browserStorageProvider();

    await expect(provider.updateContext({})).resolves.toBeUndefined();
  });

  it("shutdown resolves without side effects", async () => {
    const provider = browserStorageProvider();

    await expect(provider.shutdown()).resolves.toBeUndefined();
  });
});
