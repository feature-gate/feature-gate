import { describe, expect, it } from "vitest";

import { mockProvider } from "../../src/providers/mock";
import { mockProviderConfigExample } from "../examples/provider-config.example";

describe("mockProvider", () => {
  it("is not initialized before initialize() is called", () => {
    const provider = mockProvider();

    expect(provider.initialized).toBe(false);
  });

  it("becomes initialized after initialize() resolves", async () => {
    const provider = mockProvider();

    await provider.initialize();

    expect(provider.initialized).toBe(true);
  });

  it("resolves updateContext and shutdown without side effects", async () => {
    const provider = mockProvider();

    await expect(provider.updateContext({})).resolves.toBeUndefined();
    await expect(provider.shutdown()).resolves.toBeUndefined();
  });
});

describe.each([
  {
    description: "should return the configured flag value when the flag exists",
    flags: { known: true },
    flag: "known",
    fallback: undefined,
    expected: true,
  },
  {
    description: "should return the fallback when the flag is missing",
    flags: { known: true },
    flag: "missing",
    fallback: true,
    expected: true,
  },
  {
    description: "should default the fallback to false when omitted",
    flags: undefined,
    flag: "missing",
    fallback: undefined,
    expected: false,
  },
])(
  "given mockProvider.isEnabledSync / isEnabled",
  ({ description, flags, flag, fallback, expected }) => {
    const provider = mockProvider(mockProviderConfigExample({ flags }));

    it(description, () => {
      expect(provider.isEnabledSync({ flag, fallback })).toBe(expected);
    });

    it(`${description} (async)`, async () => {
      await expect(provider.isEnabled({ flag, fallback })).resolves.toBe(
        expected
      );
    });
  }
);

describe.each([
  {
    description:
      "should map each flag to its configured value, falling back for unknown ones",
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
  "given mockProvider.areEnabledSync / areEnabled",
  ({ description, flags, requested, fallback, expected }) => {
    const provider = mockProvider(mockProviderConfigExample({ flags }));

    it(description, () => {
      expect(provider.areEnabledSync({ flags: requested, fallback })).toEqual(
        expected
      );
    });

    it(`${description} (async)`, async () => {
      await expect(
        provider.areEnabled({ flags: requested, fallback })
      ).resolves.toEqual(expected);
    });
  }
);

describe.each([
  {
    description:
      "should return the configured config value when the key exists",
    configs: { color: "blue" },
    key: "color",
    fallback: undefined,
    expected: "blue",
  },
  {
    description: "should return the fallback when the key is missing",
    configs: { color: "blue" },
    key: "missing",
    fallback: "red",
    expected: "red",
  },
])(
  "given mockProvider.getConfigSync / getConfig",
  ({ description, configs, key, fallback, expected }) => {
    const provider = mockProvider(mockProviderConfigExample({ configs }));

    it(description, () => {
      expect(provider.getConfigSync({ key, fallback })).toBe(expected);
    });

    it(`${description} (async)`, async () => {
      await expect(provider.getConfig({ key, fallback })).resolves.toBe(
        expected
      );
    });
  }
);
