import { describe, expect, it } from 'vitest';
import { type FeatureProvider, featureManagement, mockProvider } from '../src';

describe('given featureManagement', () => {
  it('should evaluate flags via mock provider', async () => {
    const svc = await featureManagement(mockProvider({ flags: { 'my-flag': true } }));
    expect(svc.isEnabledSync({ flag: 'my-flag' })).toBe(true);
    expect(svc.isEnabledSync({ flag: 'other-flag' })).toBe(false);
  });

  it('should retrieve config via mock provider', async () => {
    const svc = await featureManagement(mockProvider({ configs: { 'my-config': { foo: 'bar' } } }));
    expect(svc.getConfigSync({ key: 'my-config' })).toEqual({ foo: 'bar' });
    expect(svc.getConfigSync({ key: 'missing', fallback: 42 })).toBe(42);
  });

  it('should return defaults when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => false)),
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabled: () => Promise.resolve(true),
      isEnabledSync: () => true,
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(svc.isEnabledSync({ flag: 'any-flag' })).toBe(false);
    expect(svc.getConfigSync({ key: 'any-key', fallback: 'default' })).toBe('default');
    expect(svc.areEnabledSync({ flags: ['a', 'b'] })).toEqual([false, false]);
  });

  it('should return defaults when provider throws during evaluation', async () => {
    const throwing: FeatureProvider = {
      areEnabled: () => Promise.reject(new Error('boom')),
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfigSync: () => {
        throw new Error('boom');
      },
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      getConfig: () => {
        throw new Error('boom');
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(svc.isEnabledSync({ flag: 'any-flag' })).toBe(false);
    expect(svc.getConfigSync({ key: 'any-key', fallback: 'default' })).toBe('default');
    expect(svc.areEnabledSync({ flags: ['a', 'b'] })).toEqual([false, false]);
  });

  it('should shut down cleanly', async () => {
    let destroyed = false;
    const provider: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => false)),
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.resolve(false),
      isEnabledSync: () => false,
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      shutdown: () => {
        destroyed = true;
        return Promise.resolve();
      },
    };
    const svc = await featureManagement(provider);
    await svc.shutdown();
    expect(destroyed).toBe(true);
  });
});

describe('given featureManagement.areEnabledSync', () => {
  it('should return boolean array matching flags order', async () => {
    const svc = await featureManagement(mockProvider({ flags: { 'flag-a': true, 'flag-b': false, 'flag-c': true } }));
    expect(svc.areEnabledSync({ flags: ['flag-a', 'flag-b', 'flag-c'] })).toEqual([true, false, true]);
  });

  it('should return all false when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => true)),
      areEnabledSync: ({ flags }) => flags.map(() => true),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabled: () => Promise.resolve(true),
      isEnabledSync: () => true,
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(svc.areEnabledSync({ flags: ['a', 'b', 'c'] })).toEqual([false, false, false]);
  });

  it('should return false per flag when provider throws during evaluation', async () => {
    const throwing: FeatureProvider = {
      areEnabled: () => Promise.reject(new Error('boom')),
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(svc.areEnabledSync({ flags: ['x', 'y'] })).toEqual([false, false]);
  });

  it('should return empty array for empty flags list', async () => {
    const svc = await featureManagement(mockProvider());
    expect(svc.areEnabledSync({ flags: [] })).toEqual([]);
  });

  it('should pass context to each flag evaluation', async () => {
    let capturedContext: { flags: string[]; userId?: string } | undefined;
    const provider: FeatureProvider = {
      areEnabled: ({ flags, context }) => {
        capturedContext = { flags, userId: context?.userId };
        return Promise.resolve(flags.map(() => true));
      },
      areEnabledSync: ({ flags, context }) => {
        capturedContext = { flags, userId: context?.userId };
        return flags.map(() => true);
      },
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: ({ flag, context }) => {
        void flag;
        void context;
        return Promise.resolve(true);
      },
      isEnabledSync: ({ flag, context }) => {
        void flag;
        void context;
        return true;
      },
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(provider);
    svc.areEnabledSync({ flags: ['a', 'b'], context: { userId: 'u-1' } });
    expect(capturedContext).toEqual({ flags: ['a', 'b'], userId: 'u-1' });
  });
});

describe('given featureManagement.areEnabled', () => {
  it('should return boolean array matching flags order', async () => {
    const svc = await featureManagement(mockProvider({ flags: { 'flag-a': true, 'flag-b': false, 'flag-c': true } }));
    expect(await svc.areEnabled({ flags: ['flag-a', 'flag-b', 'flag-c'] })).toEqual([true, false, true]);
  });

  it('should return all false when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => true)),
      areEnabledSync: ({ flags }) => flags.map(() => true),
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabled: () => Promise.resolve(true),
      isEnabledSync: () => true,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(await svc.areEnabled({ flags: ['a', 'b', 'c'] })).toEqual([false, false, false]);
  });

  it('should return false per flag when provider rejects during evaluation', async () => {
    const throwing: FeatureProvider = {
      areEnabled: () => Promise.reject(new Error('boom')),
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(await svc.areEnabled({ flags: ['x', 'y'] })).toEqual([false, false]);
  });

  it('should return empty array for empty flags list', async () => {
    const svc = await featureManagement(mockProvider());
    expect(await svc.areEnabled({ flags: [] })).toEqual([]);
  });

  it('should pass context to each flag evaluation', async () => {
    let capturedContext: { flags: string[]; userId?: string } | undefined;
    const provider: FeatureProvider = {
      areEnabled: ({ flags, context }) => {
        capturedContext = { flags, userId: context?.userId };
        return Promise.resolve(flags.map(() => true));
      },
      areEnabledSync: ({ flags }) => flags.map(() => true),
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.resolve(true),
      isEnabledSync: () => true,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(provider);
    await svc.areEnabled({ flags: ['a', 'b'], context: { userId: 'u-1' } });
    expect(capturedContext).toEqual({ flags: ['a', 'b'], userId: 'u-1' });
  });
});

describe('given featureManagement.getConfig', () => {
  it('should retrieve config via mock provider', async () => {
    const svc = await featureManagement(mockProvider({ configs: { 'my-config': { foo: 'bar' } } }));
    expect(await svc.getConfig({ key: 'my-config' })).toEqual({ foo: 'bar' });
    expect(await svc.getConfig({ key: 'missing', fallback: 42 })).toBe(42);
  });

  it('should return fallback when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => false)),
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfig: <T>({ fallback }: { key: string; fallback: T }) => Promise.resolve(fallback),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabled: () => Promise.resolve(false),
      isEnabledSync: () => false,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(await svc.getConfig({ key: 'any-key', fallback: 'default' })).toBe('default');
  });

  it('should return fallback when provider rejects during retrieval', async () => {
    const throwing: FeatureProvider = {
      areEnabled: () => Promise.reject(new Error('boom')),
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfig: () => Promise.reject(new Error('boom')),
      getConfigSync: () => {
        throw new Error('boom');
      },
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(await svc.getConfig({ key: 'any-key', fallback: 'default' })).toBe('default');
  });

  it('should pass context to provider', async () => {
    let capturedContext: { key: string; userId?: string } | undefined;
    const provider: FeatureProvider = {
      areEnabled: ({ flags }) => Promise.resolve(flags.map(() => false)),
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfig: ({ key, context, fallback }) => {
        capturedContext = { key, userId: context?.userId };
        return Promise.resolve(fallback);
      },
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabled: () => Promise.resolve(false),
      isEnabledSync: () => false,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(provider);
    await svc.getConfig({ key: 'k', fallback: null, context: { userId: 'u-1' } });
    expect(capturedContext).toEqual({ key: 'k', userId: 'u-1' });
  });
});

describe('given mockProvider', () => {
  it('should default to false and undefined when config is empty', () => {
    const p = mockProvider();
    expect(p.isEnabledSync({ flag: 'flag' })).toBe(false);
    expect(p.getConfigSync({ key: 'key', fallback: 'fallback' })).toBe('fallback');
  });

  it('should override flags and configs', () => {
    const p = mockProvider({ flags: { f: true }, configs: { k: { v: 1 } } });
    expect(p.isEnabledSync({ flag: 'f' })).toBe(true);
    expect(p.getConfigSync({ key: 'k', fallback: null })).toEqual({ v: 1 });
  });
});
