import { beforeEach, describe, expect, it } from "vitest";

import { baseProvider } from "../../src/providers/base";

describe("baseProvider", () => {
  beforeEach(() => {
    Object.assign(baseProvider, { initialized: false });
  });

  it("starts uninitialized", () => {
    expect(baseProvider.initialized).toBe(false);
  });

  it("marks itself initialized after initialize resolves", async () => {
    await baseProvider.initialize();

    expect(baseProvider.initialized).toBe(true);
  });

  it("resolves shutdown without side effects", async () => {
    await expect(baseProvider.shutdown()).resolves.toBeUndefined();
  });
});

describe.each([
  {
    description: 'should throw when calling "isEnabledSync"',
    invoke: () => baseProvider.isEnabledSync({ flag: "any" }),
    expectedMessage: 'FeatureProvider: "isEnabledSync" is not implemented',
  },
  {
    description: 'should throw when calling "areEnabledSync"',
    invoke: () => baseProvider.areEnabledSync({ flags: ["any"] }),
    expectedMessage: 'FeatureProvider: "areEnabledSync" is not implemented',
  },
  {
    description: 'should throw when calling "getConfigSync"',
    invoke: () => baseProvider.getConfigSync({ key: "any" }),
    expectedMessage: 'FeatureProvider: "getConfigSync" is not implemented',
  },
])(
  "given unimplemented sync methods on baseProvider",
  ({ description, invoke, expectedMessage }) => {
    it(description, () => {
      expect(invoke).toThrow(expectedMessage);
    });
  }
);

describe.each([
  {
    description: 'should reject when calling "isEnabled"',
    invoke: () => baseProvider.isEnabled({ flag: "any" }),
    expectedMessage: 'FeatureProvider: "isEnabled" is not implemented',
  },
  {
    description: 'should reject when calling "areEnabled"',
    invoke: () => baseProvider.areEnabled({ flags: ["any"] }),
    expectedMessage: 'FeatureProvider: "areEnabled" is not implemented',
  },
  {
    description: 'should reject when calling "getConfig"',
    invoke: () => baseProvider.getConfig({ key: "any" }),
    expectedMessage: 'FeatureProvider: "getConfig" is not implemented',
  },
  {
    description: 'should reject when calling "updateContext"',
    invoke: () => baseProvider.updateContext({}),
    expectedMessage: 'FeatureProvider: "updateContext" is not implemented',
  },
])(
  "given unimplemented async methods on baseProvider",
  ({ description, invoke, expectedMessage }) => {
    it(description, async () => {
      await expect(invoke()).rejects.toThrow(expectedMessage);
    });
  }
);
