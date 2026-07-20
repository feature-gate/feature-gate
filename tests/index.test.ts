import { describe, expect, it } from 'vitest';
import { type FeatureProvider, featureManagement, mockProvider } from '../src';

describe('featureManagement', () => {
  it('evaluates flags via mock provider', async () => {
    const svc = await featureManagement(mockProvider({ flags: { 'my-flag': true } }));
    expect(svc.isEnabledSync({ flag: 'my-flag' })).toBe(true);
    expect(svc.isEnabledSync({ flag: 'other-flag' })).toBe(false);
  });

  it('retrieves config via mock provider', async () => {
    const svc = await featureManagement(mockProvider({ configs: { 'my-config': { foo: 'bar' } } }));
    expect(svc.getConfigSync({ key: 'my-config' })).toEqual({ foo: 'bar' });
    expect(svc.getConfigSync({ key: 'missing', fallback: 42 })).toBe(42);
  });

  it('returns defaults when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => true,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(svc.isEnabledSync({ flag: 'any-flag' })).toBe(false);
    expect(svc.getConfigSync({ key: 'any-key', fallback: 'default' })).toBe('default');
    expect(svc.areEnabledSync({ flags: ['a', 'b'] })).toEqual([false, false]);
  });

  it('returns defaults when provider throws during evaluation', async () => {
    const throwing: FeatureProvider = {
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfigSync: () => {
        throw new Error('boom');
      },
      initialize: () => Promise.resolve(),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(svc.isEnabledSync({ flag: 'any-flag' })).toBe(false);
    expect(svc.getConfigSync({ key: 'any-key', fallback: 'default' })).toBe('default');
    expect(svc.areEnabledSync({ flags: ['a', 'b'] })).toEqual([false, false]);
  });

  it('shuts down cleanly', async () => {
    let destroyed = false;
    const provider: FeatureProvider = {
      areEnabledSync: ({ flags }) => flags.map(() => false),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabledSync: () => false,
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

describe('featureManagement.areEnabled', () => {
  it('returns boolean array matching flags order', async () => {
    const svc = await featureManagement(mockProvider({ flags: { 'flag-a': true, 'flag-b': false, 'flag-c': true } }));
    expect(svc.areEnabledSync({ flags: ['flag-a', 'flag-b', 'flag-c'] })).toEqual([true, false, true]);
  });

  it('returns all false when provider init fails', async () => {
    const failing: FeatureProvider = {
      areEnabledSync: ({ flags }) => flags.map(() => true),
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.reject(new Error('boom')),
      isEnabledSync: () => true,
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(failing);
    expect(svc.areEnabledSync({ flags: ['a', 'b', 'c'] })).toEqual([false, false, false]);
  });

  it('returns false per flag when provider throws during evaluation', async () => {
    const throwing: FeatureProvider = {
      areEnabledSync: () => {
        throw new Error('boom');
      },
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabledSync: () => {
        throw new Error('boom');
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(throwing);
    expect(svc.areEnabledSync({ flags: ['x', 'y'] })).toEqual([false, false]);
  });

  it('returns empty array for empty flags list', async () => {
    const svc = await featureManagement(mockProvider());
    expect(svc.areEnabledSync({ flags: [] })).toEqual([]);
  });

  it('passes context to each flag evaluation', async () => {
    let capturedContext: { flags: string[]; userId?: string } | undefined;
    const provider: FeatureProvider = {
      getConfigSync: <T>({ fallback }: { key: string; fallback: T }) => fallback,
      initialize: () => Promise.resolve(),
      isEnabledSync: ({ flag, context }) => {
        void flag;
        void context;
        return true;
      },
      areEnabledSync: ({ flags, context }) => {
        capturedContext = { flags, userId: context?.userId };
        return flags.map(() => true);
      },
      shutdown: () => Promise.resolve(),
    };
    const svc = await featureManagement(provider);
    svc.areEnabledSync({ flags: ['a', 'b'], context: { userId: 'u-1' } });
    expect(capturedContext).toEqual({ flags: ['a', 'b'], userId: 'u-1' });
  });
});

describe('mockProvider', () => {
  it('defaults to false and undefined when config is empty', () => {
    const p = mockProvider();
    expect(p.isEnabled({ flag: 'flag' })).toBe(false);
    expect(p.getConfig({ key: 'key', fallback: 'fallback' })).toBe('fallback');
  });

  it('overrides flags and configs', () => {
    const p = mockProvider({ flags: { f: true }, configs: { k: { v: 1 } } });
    expect(p.isEnabled({ flag: 'f' })).toBe(true);
    expect(p.getConfig({ key: 'k', fallback: null })).toEqual({ v: 1 });
  });
});
