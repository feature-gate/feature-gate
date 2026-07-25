import { beforeEach, describe, expect, it, vi } from "vitest";

const initializeAsync = vi.fn().mockResolvedValue(undefined);
const checkGate = vi.fn();
const getDynamicConfig = vi.fn();
const updateUserAsync = vi.fn().mockResolvedValue(undefined);
const shutdown = vi.fn().mockResolvedValue(undefined);

vi.mock("@statsig/js-client", () => ({
  StatsigClient: vi.fn().mockImplementation(function StatsigClientMock() {
    return {
      initializeAsync,
      checkGate,
      getDynamicConfig,
      updateUserAsync,
      shutdown,
    };
  }),
}));

vi.mock("uuid", () => ({
  v7: () => "generated-uuid",
}));

const { StatsigClient } = await import("@statsig/js-client");
const { statsigProvider } = await import("../../src/providers/statsig");
const { statsigProviderConfigExample } = await import(
  "../examples/provider-config.example"
);
const { featureContextExample } = await import(
  "../examples/feature-context.example"
);

beforeEach(() => {
  vi.clearAllMocks();
  checkGate.mockReturnValue(false);
  getDynamicConfig.mockReturnValue({ value: undefined });
  initializeAsync.mockResolvedValue(undefined);
  updateUserAsync.mockResolvedValue(undefined);
  shutdown.mockResolvedValue(undefined);
});

describe("statsigProvider", () => {
  it("is not initialized before initialize() is called", () => {
    const provider = statsigProvider(statsigProviderConfigExample());

    expect(provider.initialized).toBe(false);
  });

  it("initializes the underlying Statsig client and flips initialized to true", async () => {
    const provider = statsigProvider(statsigProviderConfigExample());

    await provider.initialize();

    expect(initializeAsync).toHaveBeenCalledTimes(1);
    expect(provider.initialized).toBe(true);
  });

  it("passes the configured environment tier to the Statsig client", () => {
    statsigProvider(
      statsigProviderConfigExample({ environment: "production" })
    );

    expect(StatsigClient).toHaveBeenCalledWith(
      expect.any(String),
      {},
      { environment: { tier: "production" } }
    );
  });

  it("omits the environment option when none is configured", () => {
    statsigProvider({ clientKey: "client-key" });

    expect(StatsigClient).toHaveBeenCalledWith(
      expect.any(String),
      {},
      { environment: undefined }
    );
  });

  it("propagates errors from the Statsig client during initialize", async () => {
    initializeAsync.mockRejectedValueOnce(new Error("network down"));
    const provider = statsigProvider(statsigProviderConfigExample());

    await expect(provider.initialize()).rejects.toThrow("network down");
  });

  it("shuts down the underlying Statsig client", async () => {
    const provider = statsigProvider(statsigProviderConfigExample());

    await provider.shutdown();

    expect(shutdown).toHaveBeenCalledTimes(1);
  });

  it("forwards the mapped user context on updateContext", async () => {
    const provider = statsigProvider(statsigProviderConfigExample());
    const context = featureContextExample({
      userId: "user-1",
      sessionId: "session-1",
      ip: "1.2.3.4",
      properties: { plan: "pro" },
    });

    await provider.updateContext(context);

    expect(updateUserAsync).toHaveBeenCalledWith({
      custom: { plan: "pro" },
      customIDs: { sessionId: "session-1" },
      ip: "1.2.3.4",
      userID: "user-1",
    });
  });

  it("falls back to a generated user id when the context has none", async () => {
    const provider = statsigProvider(statsigProviderConfigExample());

    await provider.updateContext({});

    expect(updateUserAsync).toHaveBeenCalledWith(
      expect.objectContaining({ userID: "generated-uuid", customIDs: {} })
    );
  });
});

describe.each([
  {
    description: "should return true when the gate is enabled",
    gateValue: true,
    expected: true,
  },
  {
    description: "should return false when the gate is disabled",
    gateValue: false,
    expected: false,
  },
])(
  "given statsigProvider.isEnabledSync / isEnabled",
  ({ description, gateValue, expected }) => {
    it(description, () => {
      checkGate.mockReturnValue(gateValue);
      const provider = statsigProvider(statsigProviderConfigExample());

      expect(provider.isEnabledSync({ flag: "any-flag" })).toBe(expected);
    });

    it(`${description} (async)`, async () => {
      checkGate.mockReturnValue(gateValue);
      const provider = statsigProvider(statsigProviderConfigExample());

      await expect(provider.isEnabled({ flag: "any-flag" })).resolves.toBe(
        expected
      );
    });
  }
);

describe("statsigProvider.areEnabledSync / areEnabled", () => {
  it("checks each requested flag independently", () => {
    checkGate.mockImplementation((flag: string) => flag === "on");
    const provider = statsigProvider(statsigProviderConfigExample());

    expect(provider.areEnabledSync({ flags: ["on", "off"] })).toEqual([
      true,
      false,
    ]);
  });

  it("checks each requested flag independently (async)", async () => {
    checkGate.mockImplementation((flag: string) => flag === "on");
    const provider = statsigProvider(statsigProviderConfigExample());

    await expect(
      provider.areEnabled({ flags: ["on", "off"] })
    ).resolves.toEqual([true, false]);
  });
});

describe.each([
  {
    description: "should return the dynamic config value when present",
    configValue: "blue",
    fallback: undefined,
    expected: "blue",
  },
  {
    description:
      "should return the fallback when the dynamic config value is undefined",
    configValue: undefined,
    fallback: "red",
    expected: "red",
  },
])(
  "given statsigProvider.getConfigSync / getConfig",
  ({ description, configValue, fallback, expected }) => {
    it(description, () => {
      getDynamicConfig.mockReturnValue({ value: configValue });
      const provider = statsigProvider(statsigProviderConfigExample());

      expect(provider.getConfigSync({ key: "color", fallback })).toBe(expected);
    });

    it(`${description} (async)`, async () => {
      getDynamicConfig.mockReturnValue({ value: configValue });
      const provider = statsigProvider(statsigProviderConfigExample());

      await expect(
        provider.getConfig({ key: "color", fallback })
      ).resolves.toBe(expected);
    });
  }
);
