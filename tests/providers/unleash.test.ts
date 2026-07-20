import { beforeEach, describe, expect, it, vi } from 'vitest';

import { unleashProvider } from '../../src/providers/unleash';
import { featureContextExample } from '../examples/feature.example';

type FakeClient = {
  isEnabled: ReturnType<typeof vi.fn>;
  getVariant: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
  emit: (event: string, ...args: unknown[]) => void;
};

const store = vi.hoisted(() => ({ client: null as FakeClient | null }));

vi.mock('unleash-client', () => ({
  Unleash: class {
    _listeners: Record<string, ((...args: unknown[]) => void)[]> = {};
    isEnabled = vi.fn();
    getVariant = vi.fn();
    destroy = vi.fn();
    constructor() {
      store.client = this as unknown as FakeClient;
    }
    once(event: string, cb: (...args: unknown[]) => void) {
      if (!this._listeners[event]) this._listeners[event] = [];
      this._listeners[event].push(cb);
    }
    emit(event: string, ...args: unknown[]) {
      for (const cb of this._listeners[event] ?? []) cb(...args);
    }
  },
}));

const defaultConfig = { appName: 'test-app', token: 'secret-token', url: 'http://unleash.example.com/api' };

beforeEach(() => {
  vi.clearAllMocks();
  store.client = null;
});

const initProvider = async () => {
  const provider = unleashProvider(defaultConfig);
  const init = provider.initialize();
  const client = store.client as FakeClient;
  client.emit('ready');
  await init;
  return { provider, client };
};

describe('unleashProvider lifecycle', () => {
  it('should start uninitialized', () => {
    expect(unleashProvider(defaultConfig).initialized).toBe(false);
  });

  it('should be initialized after ready event', async () => {
    const { provider } = await initProvider();
    expect(provider.initialized).toBe(true);
  });

  it('should reject on error event during initialize', async () => {
    const provider = unleashProvider(defaultConfig);
    const init = provider.initialize();
    const client = store.client as FakeClient;
    client.emit('error', new Error('connection failed'));
    await expect(init).rejects.toThrow('connection failed');
  });

  it('should call destroy on shutdown', async () => {
    const { provider, client } = await initProvider();
    await provider.shutdown();
    expect(client.destroy).toHaveBeenCalledOnce();
  });
});

describe.each([
  {
    description: 'should return true when client.isEnabled returns true',
    clientResult: true,
    flag: 'feature_flag',
    expected: true,
  },
  {
    description: 'should return false when client.isEnabled returns false',
    clientResult: false,
    flag: 'feature_flag',
    expected: false,
  },
])('given unleashProvider.isEnabledSync', ({ description, clientResult, flag, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    client.isEnabled.mockReturnValue(clientResult);
    expect(provider.isEnabledSync({ flag })).toBe(expected);
  });
});

describe.each([
  {
    description: 'should return mapped results for multiple flags',
    clientResults: [true, false, true],
    flags: ['flag_a', 'flag_b', 'flag_c'],
    expected: [true, false, true],
  },
  {
    description: 'should return empty array for empty input',
    clientResults: [],
    flags: [] as string[],
    expected: [],
  },
])('given unleashProvider.areEnabledSync', ({ description, clientResults, flags, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    for (const r of clientResults) client.isEnabled.mockReturnValueOnce(r);
    expect(provider.areEnabledSync({ flags })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should return parsed JSON payload',
    variant: { enabled: true, payload: { type: 'json', value: '{"rate":5}' } },
    key: 'config',
    fallback: { rate: 0 },
    expected: { rate: 5 },
  },
  {
    description: 'should return string payload',
    variant: { enabled: true, payload: { type: 'string', value: 'dark' } },
    key: 'theme',
    fallback: 'light',
    expected: 'dark',
  },
  {
    description: 'should return number payload',
    variant: { enabled: true, payload: { type: 'number', value: '42' } },
    key: 'limit',
    fallback: 0,
    expected: 42,
  },
  {
    description: 'should return csv payload as string',
    variant: { enabled: true, payload: { type: 'csv', value: 'a,b,c' } },
    key: 'list',
    fallback: '',
    expected: 'a,b,c',
  },
  {
    description: 'should return fallback when variant is disabled',
    variant: { enabled: false, payload: { type: 'string', value: 'dark' } },
    key: 'theme',
    fallback: 'light',
    expected: 'light',
  },
  {
    description: 'should return fallback when payload is absent',
    variant: { enabled: true, payload: undefined },
    key: 'theme',
    fallback: 'light',
    expected: 'light',
  },
])('given unleashProvider.getConfigSync', ({ description, variant, key, fallback, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    client.getVariant.mockReturnValue(variant);
    expect(provider.getConfigSync({ key, fallback })).toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve true when client.isEnabled returns true',
    clientResult: true,
    flag: 'feature_flag',
    expected: true,
  },
  {
    description: 'should resolve false when client.isEnabled returns false',
    clientResult: false,
    flag: 'feature_flag',
    expected: false,
  },
])('given unleashProvider.isEnabled', ({ description, clientResult, flag, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    client.isEnabled.mockReturnValue(clientResult);
    await expect(provider.isEnabled({ flag })).resolves.toBe(expected);
  });
});

describe.each([
  {
    description: 'should resolve mapped results for multiple flags',
    clientResults: [false, true],
    flags: ['flag_a', 'flag_b'],
    expected: [false, true],
  },
])('given unleashProvider.areEnabled', ({ description, clientResults, flags, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    for (const r of clientResults) client.isEnabled.mockReturnValueOnce(r);
    await expect(provider.areEnabled({ flags })).resolves.toEqual(expected);
  });
});

describe.each([
  {
    description: 'should resolve JSON config',
    variant: { enabled: true, payload: { type: 'json', value: '{"x":1}' } },
    key: 'cfg',
    fallback: { x: 0 },
    expected: { x: 1 },
  },
  {
    description: 'should resolve fallback when variant disabled',
    variant: { enabled: false },
    key: 'cfg',
    fallback: 'default',
    expected: 'default',
  },
])('given unleashProvider.getConfig', ({ description, variant, key, fallback, expected }) => {
  it(description, async () => {
    const { provider, client } = await initProvider();
    client.getVariant.mockReturnValue(variant);
    await expect(provider.getConfig({ key, fallback })).resolves.toEqual(expected);
  });
});

describe('unleashProvider context mapping', () => {
  it('should pass userId and ip from context to client.isEnabled', async () => {
    const { provider, client } = await initProvider();
    const context = featureContextExample({ userId: 'user-42', ip: '1.2.3.4' });
    provider.isEnabledSync({ flag: 'flag', context });
    expect(client.isEnabled).toHaveBeenCalledWith(
      'flag',
      expect.objectContaining({ userId: 'user-42', remoteAddress: '1.2.3.4' }),
    );
  });

  it('should pass sessionId from context to client.isEnabled', async () => {
    const { provider, client } = await initProvider();
    const context = featureContextExample({ sessionId: 'sess-77' });
    provider.isEnabledSync({ flag: 'flag', context });
    expect(client.isEnabled).toHaveBeenCalledWith('flag', expect.objectContaining({ sessionId: 'sess-77' }));
  });
});
