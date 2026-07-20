import { Context, Unleash } from 'unleash-client';

import {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
  GetConfigsSyncParams,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from '../types';

export interface UnleashProviderConfig {
  appName: string;
  environment?: string;
  refreshInterval?: number;
  token: string;
  url: string;
}

const mapFeatureContextToUnleashContext = (ctx?: FeatureContext): Context => ({
  environment: ctx?.environment,
  properties: ctx?.properties,
  remoteAddress: ctx?.ip,
  sessionId: ctx?.sessionId,
  userId: ctx?.userId,
});

const resolveConfig = <T>(client: Unleash | null, { key, context, fallback }: GetConfigSyncParams<T>): T => {
  if (!client) return fallback;

  const variant = client.getVariant(key, mapFeatureContextToUnleashContext(context));

  if (variant?.enabled && variant.payload) {
    const { type, value } = variant.payload;
    if (type === 'json') return JSON.parse(value) as T;
    if (type === 'string' || type === 'csv') return String(value) as T;
    if (type === 'number') return Number(value) as T;
  }

  return fallback;
};

export const unleashProvider = (config: UnleashProviderConfig): FeatureProvider => {
  let client: Unleash | null = null;
  let initialized = false;

  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: (): Promise<void> => {
      return new Promise<void>((resolve, reject) => {
        client = new Unleash({
          appName: config.appName,
          customHeaders: { Authorization: config.token },
          environment: config.environment ?? 'development',
          refreshInterval: config.refreshInterval ?? 15,
          url: config.url,
        });

        const timer = setTimeout(() => reject(new Error('Unleash init timeout')), 30_000);

        client.once('ready', () => {
          clearTimeout(timer);
          initialized = true;
          resolve();
        });

        client.once('error', (err: Error) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    },
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams): boolean => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return client?.isEnabled(flag, unleashContext) ?? false;
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      const unleashContext = mapFeatureContextToUnleashContext(context);

      return flags.map((flag: string) => client?.isEnabled(flag, unleashContext) ?? false);
    },
    getConfigSync: <T>(params: GetConfigSyncParams<T>): T => {
      return resolveConfig(client, params);
    },
    getConfigsSync: <T>(params: GetConfigsSyncParams<T>): T[] => {
      const { keys, context, fallback } = params;
      return keys.map((key: string) => resolveConfig(client, { key, context, fallback }));
    },
    isEnabled: ({ flag, context }: IsEnabledSyncParams): Promise<boolean> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.resolve(client?.isEnabled(flag, unleashContext) ?? false);
    },
    areEnabled: ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.all(flags.map((flag) => Promise.resolve(client?.isEnabled(flag, unleashContext) ?? false)));
    },
    getConfig: <T>(params: GetConfigSyncParams<T>): Promise<T> => {
      return Promise.resolve(resolveConfig(client, params));
    },
    getConfigs: <T>(params: GetConfigsSyncParams<T>): Promise<T[]> => {
      const { keys, context, fallback } = params;
      return Promise.resolve(keys.map((key: string) => resolveConfig(client, { key, context, fallback })));
    },
    shutdown: (): Promise<void> => {
      client?.destroy();
      return Promise.resolve();
    },
  };
};
