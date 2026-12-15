import Statsig from 'statsig-node';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { statsigProvider } from '../../src/providers/statsig';
import { featureContextExample } from '../examples/feature.example';

vi.mock('statsig-node', () => ({
  default: {
    initialize: vi.fn().mockResolvedValue(undefined),
    checkGate: vi.fn(),
    getConfig: vi.fn(),
    shutdown: vi.fn(),
  },
}));

const mockCheckGate = vi.mocked(Statsig.checkGate);
const mockGetConfig = vi.mocked(Statsig.getConfig);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('statsigProvider lifecycle', () => {
  it('should start uninitialized', () => {
    expect(statsigProvider({ serverSecret: 'secret-123' }).initialized).toBe(false);
  });

  it('should be initialized after initialize()', async () => {
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    await provider.initialize();
    expect(provider.initialized).toBe(true);
  });

  it('should call Statsig.initialize with the server secret', async () => {
    const provider = statsigProvider({ serverSecret: 'secret-abc' });
    await provider.initialize();
    expect(Statsig.initialize).toHaveBeenCalledWith('secret-abc', expect.any(Object));
  });

  it('should pass environment tier to Statsig.initialize', async () => {
    const provider = statsigProvider({ serverSecret: 'secret-abc', environment: 'production' });
    await provider.initialize();
    expect(Statsig.initialize).toHaveBeenCalledWith('secret-abc', {
      environment: { tier: 'production' },
    });
  });

  it('should default environment tier to development', async () => {
    const provider = statsigProvider({ serverSecret: 'secret-abc' });
    await provider.initialize();
    expect(Statsig.initialize).toHaveBeenCalledWith('secret-abc', {
      environment: { tier: 'development' },
    });
  });

  it('should call Statsig.shutdown on shutdown()', async () => {
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    await provider.shutdown();
    expect(Statsig.shutdown).toHaveBeenCalledOnce();
  });
});

describe.each([
  {
    description: 'should return true when Statsig.checkGate returns true',
    gateResult: true,
    flag: 'feature_flag',
    expected: true,
  },
  {
    description: 'should return false when Statsig.checkGate returns false',
    gateResult: false,
    flag: 'feature_flag',
    expected: false,
  },
])('given statsigProvider.isEnabledSync', ({ description, gateResult, flag, expected }) => {
  it(description, () => {
    mockCheckGate.mockReturnValue(gateResult);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    expect(provider.isEnabledSync({ flag })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should return mapped results for multiple flags',
    gateResults: [true, false, true],
    flags: ['flag_a', 'flag_b', 'flag_c'],
    expected: [true, false, true],
  },
  {
    description: 'should return empty array for empty flags',
    gateResults: [],
    flags: [] as string[],
    expected: [],
  },
])('given statsigProvider.areEnabledSync', ({ description, gateResults, flags, expected }) => {
  it(description, () => {
    for (const result of gateResults) mockCheckGate.mockReturnValueOnce(result);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    expect(provider.areEnabledSync({ flags })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should return config value from Statsig',
    configValue: { timeout: 30 },
    key: 'api_config',
    fallback: { timeout: 10 },
    expected: { timeout: 30 },
  },
  {
    description: 'should return fallback when Statsig config value is null',
    configValue: null,
    key: 'api_config',
    fallback: { timeout: 10 },
    expected: { timeout: 10 },
  },
])('given statsigProvider.getConfigSync', ({ description, configValue, key, fallback, expected }) => {
  it(description, () => {
    mockGetConfig.mockReturnValue({ value: configValue } as ReturnType<typeof Statsig.getConfig>);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    expect(provider.getConfigSync({ key, fallback })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve true when Statsig.checkGate returns true',
    gateResult: true,
    flag: 'feature_flag',
    expected: true,
  },
  {
    description: 'should resolve false when Statsig.checkGate returns false',
    gateResult: false,
    flag: 'feature_flag',
    expected: false,
  },
])('given statsigProvider.isEnabled', ({ description, gateResult, flag, expected }) => {
  it(description, async () => {
    mockCheckGate.mockReturnValue(gateResult);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    await expect(provider.isEnabled({ flag })).resolves.toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve mapped results for multiple flags',
    gateResults: [false, true],
    flags: ['flag_a', 'flag_b'],
    expected: [false, true],
  },
])('given statsigProvider.areEnabled', ({ description, gateResults, flags, expected }) => {
  it(description, async () => {
    for (const result of gateResults) mockCheckGate.mockReturnValueOnce(result);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    await expect(provider.areEnabled({ flags })).resolves.toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve config value from Statsig',
    configValue: 'dark',
    key: 'theme',
    fallback: 'light',
    expected: 'dark',
  },
  {
    description: 'should resolve fallback when Statsig config value is null',
    configValue: null,
    key: 'theme',
    fallback: 'light',
    expected: 'light',
  },
])('given statsigProvider.getConfig', ({ description, configValue, key, fallback, expected }) => {
  it(description, async () => {
    mockGetConfig.mockReturnValue({ value: configValue } as ReturnType<typeof Statsig.getConfig>);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    await expect(provider.getConfig({ key, fallback })).resolves.toBe(expected);
  });
});

describe('statsigProvider context mapping', () => {
  it('should pass userId and ip from context to Statsig user', () => {
    mockCheckGate.mockReturnValue(true);
    const context = featureContextExample({ userId: 'user-42', ip: '1.2.3.4' });
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    provider.isEnabledSync({ flag: 'flag', context });
    expect(mockCheckGate).toHaveBeenCalledWith(expect.objectContaining({ userID: 'user-42', ip: '1.2.3.4' }), 'flag');
  });

  it('should map sessionId into customIDs', () => {
    mockCheckGate.mockReturnValue(false);
    const context = featureContextExample({ sessionId: 'sess-99' });
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    provider.isEnabledSync({ flag: 'flag', context });
    expect(mockCheckGate).toHaveBeenCalledWith(
      expect.objectContaining({ customIDs: { sessionId: 'sess-99' } }),
      'flag',
    );
  });

  it('should set customIDs to empty object when sessionId is absent', () => {
    mockCheckGate.mockReturnValue(false);
    const provider = statsigProvider({ serverSecret: 'secret-123' });
    provider.isEnabledSync({ flag: 'flag' });
    expect(mockCheckGate).toHaveBeenCalledWith(expect.objectContaining({ customIDs: {} }), 'flag');
  });
});
