import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { featureManagement } from "../src/index";
import { featureContextExample } from "./examples/feature-context.example";
import { featureProviderExample } from "./examples/feature-provider.example";

let warnSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  warnSpy.mockRestore();
  errorSpy.mockRestore();
});

describe.each([
  {
    description:
      "should skip evaluation and return the fallback when the provider is not initialized",
    initialized: false,
    arg: { flag: "any-flag", fallback: true },
    expected: true,
    warnCode: "FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED",
  },
  {
    description: "should delegate to the provider when it is initialized",
    initialized: true,
    arg: { flag: "any-flag", fallback: false },
    expected: false,
    warnCode: undefined,
  },
])(
  "given featureManagement.isEnabledSync",
  ({ description, initialized, arg, expected, warnCode }) => {
    it(description, () => {
      const provider = featureProviderExample({ initialized });
      const service = featureManagement(provider);

      const result = service.isEnabledSync(arg);

      expect(result).toBe(expected);
      if (warnCode) {
        expect(warnSpy).toHaveBeenCalledWith(warnCode, expect.anything());
        expect(provider.isEnabledSync).not.toHaveBeenCalled();
      } else {
        expect(provider.isEnabledSync).toHaveBeenCalledWith(arg);
      }
    });
  }
);

it("isEnabledSync returns the fallback and logs when the provider throws", () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.isEnabledSync).mockImplementation(() => {
    throw new Error("boom");
  });
  const service = featureManagement(provider);

  const result = service.isEnabledSync({ flag: "any-flag", fallback: true });

  expect(result).toBe(true);
  expect(errorSpy).toHaveBeenCalledWith(
    "FLAG_EVALUATION_FAILED",
    expect.objectContaining({ flag: "any-flag" })
  );
});

it("areEnabledSync returns the fallback for every flag when the provider throws", () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.areEnabledSync).mockImplementation(() => {
    throw new Error("boom");
  });
  const service = featureManagement(provider);

  const result = service.areEnabledSync({
    flags: ["a", "b"],
    fallback: true,
  });

  expect(result).toEqual([true, true]);
  expect(errorSpy).toHaveBeenCalledWith(
    "FLAGS_EVALUATION_FAILED",
    expect.objectContaining({ flags: ["a", "b"] })
  );
});

it("areEnabledSync warns and returns fallback for every flag when uninitialized", () => {
  const provider = featureProviderExample({ initialized: false });
  const service = featureManagement(provider);

  const result = service.areEnabledSync({ flags: ["a", "b"], fallback: true });

  expect(result).toEqual([true, true]);
  expect(warnSpy).toHaveBeenCalledWith(
    "FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED",
    expect.objectContaining({ flags: ["a", "b"] })
  );
  expect(provider.areEnabledSync).not.toHaveBeenCalled();
});

describe.each([
  {
    description: "should return the fallback when uninitialized",
    initialized: false,
    expected: "fallback-value",
  },
  {
    description: "should delegate to the provider when initialized",
    initialized: true,
    expected: undefined,
  },
])(
  "given featureManagement.getConfigSync",
  ({ description, initialized, expected }) => {
    it(description, () => {
      const provider = featureProviderExample({ initialized });
      const service = featureManagement(provider);

      const result = service.getConfigSync({
        key: "color",
        fallback: initialized ? undefined : "fallback-value",
      });

      expect(result).toBe(expected);
    });
  }
);

it("getConfigSync returns the fallback and logs when the provider throws", () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.getConfigSync).mockImplementation(() => {
    throw new Error("boom");
  });
  const service = featureManagement(provider);

  const result = service.getConfigSync({ key: "color", fallback: "red" });

  expect(result).toBe("red");
  expect(errorSpy).toHaveBeenCalledWith(
    "CONFIG_RETRIEVAL_FAILED",
    expect.objectContaining({ key: "color" })
  );
});

describe.each([
  {
    description:
      "should return the fallback and warn when the provider is not initialized",
    initialized: false,
    expected: true,
  },
  {
    description: "should delegate to the provider when it is initialized",
    initialized: true,
    expected: false,
  },
])(
  "given featureManagement.isEnabled",
  ({ description, initialized, expected }) => {
    it(description, async () => {
      const provider = featureProviderExample({ initialized });
      const service = featureManagement(provider);

      const result = await service.isEnabled({
        flag: "any-flag",
        fallback: true,
      });

      expect(result).toBe(expected);
    });
  }
);

it("isEnabled returns the fallback and logs when the provider rejects", async () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.isEnabled).mockRejectedValue(new Error("boom"));
  const service = featureManagement(provider);

  const result = await service.isEnabled({ flag: "any-flag", fallback: true });

  expect(result).toBe(true);
  expect(errorSpy).toHaveBeenCalledWith(
    "FLAG_EVALUATION_FAILED",
    expect.objectContaining({ flag: "any-flag" })
  );
});

it("areEnabled returns the fallback for every flag and logs when the provider rejects", async () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.areEnabled).mockRejectedValue(new Error("boom"));
  const service = featureManagement(provider);

  const result = await service.areEnabled({
    flags: ["a", "b"],
    fallback: true,
  });

  expect(result).toEqual([true, true]);
  expect(errorSpy).toHaveBeenCalledWith(
    "FLAGS_EVALUATION_FAILED",
    expect.objectContaining({ flags: ["a", "b"] })
  );
});

it("areEnabled warns and returns fallback for every flag when uninitialized", async () => {
  const provider = featureProviderExample({ initialized: false });
  const service = featureManagement(provider);

  const result = await service.areEnabled({
    flags: ["a", "b"],
    fallback: true,
  });

  expect(result).toEqual([true, true]);
  expect(provider.areEnabled).not.toHaveBeenCalled();
});

it("getConfig returns the fallback and logs when the provider rejects", async () => {
  const provider = featureProviderExample({ initialized: true });
  vi.mocked(provider.getConfig).mockRejectedValue(new Error("boom"));
  const service = featureManagement(provider);

  const result = await service.getConfig({ key: "color", fallback: "red" });

  expect(result).toBe("red");
  expect(errorSpy).toHaveBeenCalledWith(
    "CONFIG_RETRIEVAL_FAILED",
    expect.objectContaining({ key: "color" })
  );
});

it("getConfig warns and returns the fallback when uninitialized", async () => {
  const provider = featureProviderExample({ initialized: false });
  const service = featureManagement(provider);

  const result = await service.getConfig({ key: "color", fallback: "red" });

  expect(result).toBe("red");
  expect(provider.getConfig).not.toHaveBeenCalled();
});

describe("featureManagement passthrough methods", () => {
  it("updateContext delegates directly to the provider regardless of initialized state", async () => {
    const provider = featureProviderExample({ initialized: false });
    const service = featureManagement(provider);
    const context = featureContextExample();

    await service.updateContext(context);

    expect(provider.updateContext).toHaveBeenCalledWith(context);
  });

  it("shutdown delegates directly to the provider", async () => {
    const provider = featureProviderExample();
    const service = featureManagement(provider);

    await service.shutdown();

    expect(provider.shutdown).toHaveBeenCalledTimes(1);
  });
});
