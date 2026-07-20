import { describe, expect, it } from 'vitest';

import { baseProvider } from '../../src/providers/base';
import { areEnabledParamsExample, getConfigParamsExample, isEnabledParamsExample } from '../examples/feature.example';

describe('baseProvider', () => {
  it('should start uninitialized', () => {
    expect(baseProvider.initialized).toBe(false);
  });

  it('should set initialized to true after initialize()', async () => {
    const provider = Object.create(baseProvider);
    await provider.initialize();
    expect(provider.initialized).toBe(true);
  });

  it('should resolve shutdown without error', async () => {
    await expect(baseProvider.shutdown()).resolves.toBeUndefined();
  });
});

describe.each([
  {
    description: 'should throw when isEnabledSync is called',
    method: 'isEnabledSync' as const,
    args: [isEnabledParamsExample()],
  },
  {
    description: 'should throw when areEnabledSync is called',
    method: 'areEnabledSync' as const,
    args: [areEnabledParamsExample()],
  },
  {
    description: 'should throw when getConfigSync is called',
    method: 'getConfigSync' as const,
    args: [getConfigParamsExample()],
  },
])('given unimplemented sync method', ({ description, method, args }) => {
  it(description, () => {
    expect(() => (baseProvider[method] as (...a: unknown[]) => unknown)(...args)).toThrow(
      `FeatureProvider: "${method}" is not implemented`,
    );
  });
});

describe.each([
  {
    description: 'should reject when isEnabled is called',
    method: 'isEnabled' as const,
    args: [isEnabledParamsExample()],
  },
  {
    description: 'should reject when areEnabled is called',
    method: 'areEnabled' as const,
    args: [areEnabledParamsExample()],
  },
  {
    description: 'should reject when getConfig is called',
    method: 'getConfig' as const,
    args: [getConfigParamsExample()],
  },
])('given unimplemented async method', ({ description, method, args }) => {
  it(description, async () => {
    await expect((baseProvider[method] as (...a: unknown[]) => Promise<unknown>)(...args)).rejects.toThrow(
      `FeatureProvider: "${method}" is not implemented`,
    );
  });
});
