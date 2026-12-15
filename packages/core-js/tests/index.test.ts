import { describe, expect, it, vi } from 'vitest';

import { baseProvider, featureManagement, mockProvider } from '../src/index';
import {
  areEnabledParamsExample,
  featureContextExample,
  getConfigParamsExample,
  isEnabledParamsExample,
} from './examples/feature.example';

describe('baseProvider', () => {
  it('should start uninitialized', () => {
    expect(baseProvider.initialized).toBe(false);
  });

  it('should set initialized after initialize()', async () => {
    const provider = Object.create(baseProvider);
    await provider.initialize();
    expect(provider.initialized).toBe(true);
  });

  it('should resolve shutdown without error', async () => {
    await expect(baseProvider.shutdown()).resolves.toBeUndefined();
  });

  describe.each([
    {
      description: 'should throw for isEnabledSync',
      method: 'isEnabledSync' as const,
      args: [isEnabledParamsExample()],
    },
    {
      description: 'should throw for areEnabledSync',
      method: 'areEnabledSync' as const,
      args: [areEnabledParamsExample()],
    },
    {
      description: 'should throw for getConfigSync',
      method: 'getConfigSync' as const,
      args: [getConfigParamsExample()],
    },
  ])('given unimplemented sync methods', ({ description, method, args }) => {
    it(description, () => {
      expect(() => (baseProvider[method] as (...a: unknown[]) => unknown)(...args)).toThrow(
        `FeatureProvider: "${method}" is not implemented`,
      );
    });
  });

  describe.each([
    {
      description: 'should reject for isEnabled',
      method: 'isEnabled' as const,
      args: [isEnabledParamsExample()],
    },
    {
      description: 'should reject for areEnabled',
      method: 'areEnabled' as const,
      args: [areEnabledParamsExample()],
    },
    {
      description: 'should reject for getConfig',
      method: 'getConfig' as const,
      args: [getConfigParamsExample()],
    },
  ])('given unimplemented async methods', ({ description, method, args }) => {
    it(description, async () => {
      await expect((baseProvider[method] as (...a: unknown[]) => Promise<unknown>)(...args)).rejects.toThrow(
        `FeatureProvider: "${method}" is not implemented`,
      );
    });
  });
});

describe.each([
  {
    description: 'should return false for unknown flag (sync)',
    flags: {},
    flag: 'unknown_flag',
    expected: false,
  },
  {
    description: 'should return true for known enabled flag (sync)',
    flags: { my_flag: true },
    flag: 'my_flag',
    expected: true,
  },
  {
    description: 'should return false for explicitly disabled flag (sync)',
    flags: { my_flag: false },
    flag: 'my_flag',
    expected: false,
  },
] as { description: string; flags: Record<string, boolean>; flag: string; expected: boolean }[])(
  'given mockProvider.isEnabledSync',
  ({ description, flags, flag, expected }) => {
    it(description, async () => {
      const provider = mockProvider({ flags });
      await provider.initialize();
      expect(provider.isEnabledSync({ flag })).toBe(expected);
    });
  },
);

describe.each([
  {
    description: 'should return array of false for unknown flags',
    flags: {},
    input: ['a', 'b'],
    expected: [false, false],
  },
  {
    description: 'should return mixed results for partially enabled flags',
    flags: { a: true, b: false },
    input: ['a', 'b'],
    expected: [true, false],
  },
  {
    description: 'should return empty array for empty input',
    flags: { a: true },
    input: [],
    expected: [],
  },
] as { description: string; flags: Record<string, boolean>; input: string[]; expected: boolean[] }[])(
  'given mockProvider.areEnabledSync',
  ({ description, flags, input, expected }) => {
    it(description, async () => {
      const provider = mockProvider({ flags });
      await provider.initialize();
      expect(provider.areEnabledSync({ flags: input })).toEqual(expected);
    });
  },
);

describe.each([
  {
    description: 'should return fallback for missing config key',
    configs: {},
    key: 'missing',
    fallback: 'default_value',
    expected: 'default_value',
  },
  {
    description: 'should return stored config value',
    configs: { theme: 'dark' },
    key: 'theme',
    fallback: 'light',
    expected: 'dark',
  },
])('given mockProvider.getConfigSync', ({ description, configs, key, fallback, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ configs });
    await provider.initialize();
    expect(provider.getConfigSync({ key, fallback })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve true for enabled async flag',
    flags: { async_flag: true },
    flag: 'async_flag',
    expected: true,
  },
  {
    description: 'should resolve false for unknown async flag',
    flags: {},
    flag: 'nope',
    expected: false,
  },
] as { description: string; flags: Record<string, boolean>; flag: string; expected: boolean }[])(
  'given mockProvider.isEnabled (async)',
  ({ description, flags, flag, expected }) => {
    it(description, async () => {
      const provider = mockProvider({ flags });
      await provider.initialize();
      await expect(provider.isEnabled({ flag })).resolves.toBe(expected);
    });
  },
);

describe.each([
  {
    description: 'should resolve array for async areEnabled',
    flags: { x: true, y: false },
    input: ['x', 'y', 'z'],
    expected: [true, false, false],
  },
])('given mockProvider.areEnabled (async)', ({ description, flags, input, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    await provider.initialize();
    await expect(provider.areEnabled({ flags: input })).resolves.toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve stored config async',
    configs: { rate: 42 },
    key: 'rate',
    fallback: 0,
    expected: 42,
  },
  {
    description: 'should resolve fallback when key missing async',
    configs: {},
    key: 'rate',
    fallback: 99,
    expected: 99,
  },
])('given mockProvider.getConfig (async)', ({ description, configs, key, fallback, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ configs });
    await provider.initialize();
    await expect(provider.getConfig({ key, fallback })).resolves.toBe(expected);
  });
});

describe('mockProvider lifecycle', () => {
  it('should start uninitialized', () => {
    expect(mockProvider().initialized).toBe(false);
  });

  it('should be initialized after initialize()', async () => {
    const provider = mockProvider();
    await provider.initialize();
    expect(provider.initialized).toBe(true);
  });

  it('should resolve shutdown', async () => {
    const provider = mockProvider();
    await expect(provider.shutdown()).resolves.toBeUndefined();
  });
});

describe.each([
  {
    description: 'should return false when provider is not initialized (isEnabledSync)',
    initialized: false,
    flag: 'my_flag',
    flags: { my_flag: true },
    expected: false,
  },
  {
    description: 'should return provider value when initialized (isEnabledSync)',
    initialized: true,
    flag: 'my_flag',
    flags: { my_flag: true },
    expected: true,
  },
  {
    description: 'should return false when flag is disabled and initialized (isEnabledSync)',
    initialized: true,
    flag: 'my_flag',
    flags: { my_flag: false },
    expected: false,
  },
])('given featureManagement.isEnabledSync', ({ description, initialized, flag, flags, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    expect(service.isEnabledSync({ flag })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should return all false when not initialized (areEnabledSync)',
    initialized: false,
    input: ['a', 'b'],
    flags: { a: true, b: true },
    expected: [false, false],
  },
  {
    description: 'should return provider values when initialized (areEnabledSync)',
    initialized: true,
    input: ['a', 'b'],
    flags: { a: true, b: false },
    expected: [true, false],
  },
])('given featureManagement.areEnabledSync', ({ description, initialized, input, flags, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    expect(service.areEnabledSync({ flags: input })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should return fallback when not initialized (getConfigSync)',
    initialized: false,
    key: 'theme',
    fallback: 'light',
    configs: { theme: 'dark' },
    expected: 'light',
  },
  {
    description: 'should return config value when initialized (getConfigSync)',
    initialized: true,
    key: 'theme',
    fallback: 'light',
    configs: { theme: 'dark' },
    expected: 'dark',
  },
  {
    description: 'should return undefined fallback when key missing and initialized',
    initialized: true,
    key: 'missing',
    fallback: undefined,
    configs: {},
    expected: undefined,
  },
])('given featureManagement.getConfigSync', ({ description, initialized, key, fallback, configs, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ configs });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    expect(service.getConfigSync({ key, fallback })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve false when not initialized (isEnabled)',
    initialized: false,
    flag: 'my_flag',
    flags: { my_flag: true },
    expected: false,
  },
  {
    description: 'should resolve true when initialized and flag enabled (isEnabled)',
    initialized: true,
    flag: 'my_flag',
    flags: { my_flag: true },
    expected: true,
  },
])('given featureManagement.isEnabled (async)', ({ description, initialized, flag, flags, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    await expect(service.isEnabled({ flag })).resolves.toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve all false when not initialized (areEnabled)',
    initialized: false,
    input: ['a', 'b'],
    flags: { a: true, b: true },
    expected: [false, false],
  },
  {
    description: 'should resolve provider values when initialized (areEnabled)',
    initialized: true,
    input: ['a', 'b'],
    flags: { a: true, b: false },
    expected: [true, false],
  },
])('given featureManagement.areEnabled (async)', ({ description, initialized, input, flags, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    await expect(service.areEnabled({ flags: input })).resolves.toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve fallback when not initialized (getConfig)',
    initialized: false,
    key: 'theme',
    fallback: 'light',
    configs: { theme: 'dark' },
    expected: 'light',
  },
  {
    description: 'should resolve config value when initialized (getConfig)',
    initialized: true,
    key: 'theme',
    fallback: 'light',
    configs: { theme: 'dark' },
    expected: 'dark',
  },
])('given featureManagement.getConfig (async)', ({ description, initialized, key, fallback, configs, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ configs });
    if (initialized) await provider.initialize();
    const service = featureManagement(provider);
    await expect(service.getConfig({ key, fallback })).resolves.toBe(expected);
  });
});

describe('featureManagement error handling', () => {
  it('should return false and not throw when isEnabledSync throws', async () => {
    const provider = mockProvider({ flags: { boom: true } });
    await provider.initialize();
    vi.spyOn(provider, 'isEnabledSync').mockImplementation(() => {
      throw new Error('provider error');
    });
    const service = featureManagement(provider);
    expect(() => service.isEnabledSync({ flag: 'boom' })).not.toThrow();
    expect(service.isEnabledSync({ flag: 'boom' })).toBe(false);
  });

  it('should return all false and not throw when areEnabledSync throws', async () => {
    const provider = mockProvider();
    await provider.initialize();
    vi.spyOn(provider, 'areEnabledSync').mockImplementation(() => {
      throw new Error('provider error');
    });
    const service = featureManagement(provider);
    expect(service.areEnabledSync({ flags: ['a', 'b'] })).toEqual([false, false]);
  });

  it('should return fallback and not throw when getConfigSync throws', async () => {
    const provider = mockProvider();
    await provider.initialize();
    vi.spyOn(provider, 'getConfigSync').mockImplementation(() => {
      throw new Error('provider error');
    });
    const service = featureManagement(provider);
    expect(service.getConfigSync({ key: 'k', fallback: 'fb' })).toBe('fb');
  });

  it('should resolve false and not reject when isEnabled throws', async () => {
    const provider = mockProvider();
    await provider.initialize();
    vi.spyOn(provider, 'isEnabled').mockRejectedValue(new Error('async error'));
    const service = featureManagement(provider);
    await expect(service.isEnabled({ flag: 'x' })).resolves.toBe(false);
  });

  it('should resolve all false and not reject when areEnabled throws', async () => {
    const provider = mockProvider();
    await provider.initialize();
    vi.spyOn(provider, 'areEnabled').mockRejectedValue(new Error('async error'));
    const service = featureManagement(provider);
    await expect(service.areEnabled({ flags: ['a', 'b'] })).resolves.toEqual([false, false]);
  });

  it('should resolve fallback and not reject when getConfig throws', async () => {
    const provider = mockProvider();
    await provider.initialize();
    vi.spyOn(provider, 'getConfig').mockRejectedValue(new Error('async error'));
    const service = featureManagement(provider);
    await expect(service.getConfig({ key: 'k', fallback: 'fb' })).resolves.toBe('fb');
  });
});

describe('featureManagement.shutdown', () => {
  it('should delegate shutdown to the provider', async () => {
    const provider = mockProvider();
    const spy = vi.spyOn(provider, 'shutdown');
    await featureManagement(provider).shutdown();
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('featureContextExample factory', () => {
  it('should produce a valid context with overrides', () => {
    const ctx = featureContextExample({ userId: 'user-123' });
    expect(ctx.userId).toBe('user-123');
    expect(ctx.sessionId).toBeDefined();
  });
});
