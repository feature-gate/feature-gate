import { beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (...args: unknown[]) => void;

const isEnabled = vi.fn();
const getVariant = vi.fn();
const updateContext = vi.fn().mockResolvedValue(undefined);
const stop = vi.fn();
const start = vi.fn().mockResolvedValue(undefined);
const handlers: Record<string, Handler> = {};

vi.mock("unleash-proxy-client", () => ({
  UnleashClient: vi.fn().mockImplementation(function UnleashClientMock() {
    return {
      once: (event: string, cb: Handler) => {
        handlers[event] = cb;
      },
      start,
      isEnabled,
      getVariant,
      updateContext,
      stop,
    };
  }),
}));

const { UnleashClient } = await import("unleash-proxy-client");
const { unleashProvider } = await import("../../src/providers/unleash");
const { unleashProviderConfigExample } = await import(
  "../examples/provider-config.example"
);
const { featureContextExample } = await import(
  "../examples/feature-context.example"
);

const initializeAsReady = async (
  provider: ReturnType<typeof unleashProvider>
) => {
  const pending = provider.initialize();
  handlers.ready();
  await pending;
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const key of Object.keys(handlers)) delete handlers[key];
  isEnabled.mockReturnValue(false);
  getVariant.mockReturnValue(undefined);
  start.mockResolvedValue(undefined);
  updateContext.mockResolvedValue(undefined);
});

describe("unleashProvider", () => {
  it("is not initialized before the client emits ready", () => {
    const provider = unleashProvider(unleashProviderConfigExample());

    expect(provider.initialized).toBe(false);
  });

  it("becomes initialized once the client emits ready", async () => {
    const provider = unleashProvider(unleashProviderConfigExample());

    await initializeAsReady(provider);

    expect(provider.initialized).toBe(true);
  });

  it("rejects when the client emits error", async () => {
    const provider = unleashProvider(unleashProviderConfigExample());

    const pending = provider.initialize();
    handlers.error(new Error("connection refused"));

    await expect(pending).rejects.toThrow("connection refused");
  });

  it("rejects when client.start() itself rejects", async () => {
    start.mockRejectedValueOnce(new Error("start failed"));
    const provider = unleashProvider(unleashProviderConfigExample());

    await expect(provider.initialize()).rejects.toThrow("start failed");
  });

  it("applies default environment and refreshInterval when not configured", () => {
    unleashProvider({
      appName: "app",
      clientKey: "key",
      url: "https://unleash.example.com",
    });

    expect(UnleashClient).toHaveBeenCalledWith(
      expect.objectContaining({
        environment: "development",
        refreshInterval: 15_000,
      })
    );
  });

  it("passes through configured environment and refreshInterval", () => {
    unleashProvider(
      unleashProviderConfigExample({
        environment: "production",
        refreshInterval: 5000,
      })
    );

    expect(UnleashClient).toHaveBeenCalledWith(
      expect.objectContaining({
        environment: "production",
        refreshInterval: 5000,
      })
    );
  });

  it("maps the feature context to the unleash context shape on updateContext", async () => {
    const provider = unleashProvider(unleashProviderConfigExample());
    const context = featureContextExample({
      userId: "user-1",
      sessionId: "session-1",
      ip: "1.2.3.4",
      properties: { plan: "pro" },
    });

    await provider.updateContext(context);

    expect(updateContext).toHaveBeenCalledWith({
      properties: JSON.stringify({ plan: "pro" }),
      remoteAddress: "1.2.3.4",
      sessionId: "session-1",
      userId: "user-1",
    });
  });

  it("stops the underlying client on shutdown", async () => {
    const provider = unleashProvider(unleashProviderConfigExample());

    await provider.shutdown();

    expect(stop).toHaveBeenCalledTimes(1);
  });
});

describe.each([
  {
    description: "should return true when the client reports the flag enabled",
    clientValue: true,
    fallback: undefined,
    expected: true,
  },
  {
    description:
      "should return the fallback when the client returns a falsy/undefined result",
    clientValue: undefined,
    fallback: true,
    expected: true,
  },
])(
  "given unleashProvider.isEnabledSync / isEnabled",
  ({ description, clientValue, fallback, expected }) => {
    it(description, () => {
      isEnabled.mockReturnValue(clientValue);
      const provider = unleashProvider(unleashProviderConfigExample());

      expect(provider.isEnabledSync({ flag: "any-flag", fallback })).toBe(
        expected
      );
    });

    it(`${description} (async)`, async () => {
      isEnabled.mockReturnValue(clientValue);
      const provider = unleashProvider(unleashProviderConfigExample());

      await expect(
        provider.isEnabled({ flag: "any-flag", fallback })
      ).resolves.toBe(expected);
    });
  }
);

describe("unleashProvider.areEnabledSync / areEnabled", () => {
  it("checks each requested flag independently", () => {
    isEnabled.mockImplementation((flag: string) => flag === "on");
    const provider = unleashProvider(unleashProviderConfigExample());

    expect(provider.areEnabledSync({ flags: ["on", "off"] })).toEqual([
      true,
      false,
    ]);
  });

  it("checks each requested flag independently (async)", async () => {
    isEnabled.mockImplementation((flag: string) => flag === "on");
    const provider = unleashProvider(unleashProviderConfigExample());

    await expect(
      provider.areEnabled({ flags: ["on", "off"] })
    ).resolves.toEqual([true, false]);
  });
});

describe.each([
  {
    description: "should parse a JSON payload variant",
    variant: { enabled: true, payload: { type: "json", value: '{"a":1}' } },
    fallback: undefined,
    expected: { a: 1 },
  },
  {
    description: "should coerce a string payload variant",
    variant: { enabled: true, payload: { type: "string", value: "blue" } },
    fallback: undefined,
    expected: "blue",
  },
  {
    description: "should coerce a csv payload variant to a string",
    variant: { enabled: true, payload: { type: "csv", value: "a,b,c" } },
    fallback: undefined,
    expected: "a,b,c",
  },
  {
    description: "should coerce a number payload variant",
    variant: { enabled: true, payload: { type: "number", value: "42" } },
    fallback: undefined,
    expected: 42,
  },
  {
    description: "should return the fallback when the variant is disabled",
    variant: { enabled: false, payload: { type: "string", value: "blue" } },
    fallback: "red",
    expected: "red",
  },
  {
    description: "should return the fallback when the variant has no payload",
    variant: { enabled: true, payload: undefined },
    fallback: "red",
    expected: "red",
  },
  {
    description: "should return the fallback when the variant is undefined",
    variant: undefined,
    fallback: "red",
    expected: "red",
  },
  {
    description:
      "should return the fallback when the JSON payload is malformed",
    variant: { enabled: true, payload: { type: "json", value: "{not-json" } },
    fallback: "red",
    expected: "red",
  },
])(
  "given unleashProvider.getConfigSync / getConfig",
  ({ description, variant, fallback, expected }) => {
    it(description, () => {
      getVariant.mockReturnValue(variant);
      const provider = unleashProvider(unleashProviderConfigExample());

      expect(provider.getConfigSync({ key: "color", fallback })).toEqual(
        expected
      );
    });

    it(`${description} (async)`, async () => {
      getVariant.mockReturnValue(variant);
      const provider = unleashProvider(unleashProviderConfigExample());

      await expect(
        provider.getConfig({ key: "color", fallback })
      ).resolves.toEqual(expected);
    });
  }
);
