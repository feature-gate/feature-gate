import { describe, expect, it } from 'vitest';

import { mockProvider } from '../../src/providers/mock';

describe('mockProvider lifecycle', () => {
  it('should start uninitialized', () => {
    expect(mockProvider().initialized).toBe(false);
  });

  it('should be initialized after initialize()', async () => {
    const provider = mockProvider();
    await provider.initialize();
    expect(provider.initialized).toBe(true);
  });

  it('should resolve shutdown without error', async () => {
    const provider = mockProvider();
    await expect(provider.shutdown()).resolves.toBeUndefined();
  });
});

describe.each([
  {
    description: 'should return false for unknown flag',
    flags: {} as Record<string, boolean>,
    flag: 'unknown',
    expected: false,
  },
  {
    description: 'should return true for explicitly enabled flag',
    flags: { feature_a: true },
    flag: 'feature_a',
    expected: true,
  },
  {
    description: 'should return false for explicitly disabled flag',
    flags: { feature_a: false },
    flag: 'feature_a',
    expected: false,
  },
])('given mockProvider.isEnabledSync', ({ description, flags, flag, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    await provider.initialize();
    expect(provider.isEnabledSync({ flag })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should return all false for unknown flags',
    flags: {} as Record<string, boolean>,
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
    input: [] as string[],
    expected: [],
  },
])('given mockProvider.areEnabledSync', ({ description, flags, input, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    await provider.initialize();
    expect(provider.areEnabledSync({ flags: input })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should return fallback when key is missing',
    configs: {},
    key: 'missing',
    fallback: 'default',
    expected: 'default',
  },
  {
    description: 'should return stored value when key exists',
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
    description: 'should resolve true for enabled flag',
    flags: { async_flag: true },
    flag: 'async_flag',
    expected: true,
  },
  {
    description: 'should resolve false for unknown flag',
    flags: {} as Record<string, boolean>,
    flag: 'nope',
    expected: false,
  },
])('given mockProvider.isEnabled', ({ description, flags, flag, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    await provider.initialize();
    await expect(provider.isEnabled({ flag })).resolves.toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve mixed results for partial flags',
    flags: { x: true, y: false },
    input: ['x', 'y', 'z'],
    expected: [true, false, false],
  },
  {
    description: 'should resolve empty array for empty input',
    flags: {} as Record<string, boolean>,
    input: [] as string[],
    expected: [],
  },
])('given mockProvider.areEnabled', ({ description, flags, input, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ flags });
    await provider.initialize();
    await expect(provider.areEnabled({ flags: input })).resolves.toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve stored config value',
    configs: { limit: 100 },
    key: 'limit',
    fallback: 0,
    expected: 100,
  },
  {
    description: 'should resolve fallback when key is missing',
    configs: {},
    key: 'limit',
    fallback: 42,
    expected: 42,
  },
])('given mockProvider.getConfig', ({ description, configs, key, fallback, expected }) => {
  it(description, async () => {
    const provider = mockProvider({ configs });
    await provider.initialize();
    await expect(provider.getConfig({ key, fallback })).resolves.toBe(expected);
  });
});
