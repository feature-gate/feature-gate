import { type Context, Unleash } from 'unleash-client';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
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

const resolveConfig = <T>(
  client: Unleash | null,
  { key, context, fallback }: GetConfigSyncParams<T>,
): T | undefined => {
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
    isEnabledSync: ({ flag, context, fallback = false }: IsEnabledSyncParams): boolean => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return client?.isEnabled(flag, unleashContext) ?? fallback;
    },
    areEnabledSync: ({ flags, context, fallback = false }: AreEnabledSyncParams): boolean[] => {
      const unleashContext = mapFeatureContextToUnleashContext(context);

      return flags.map((flag: string) => client?.isEnabled(flag, unleashContext) ?? fallback);
    },
    getConfigSync: <T>(params: GetConfigSyncParams<T>): T | undefined => {
      return resolveConfig(client, params);
    },
    isEnabled: ({ flag, context, fallback = false }: IsEnabledSyncParams): Promise<boolean> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.resolve(client?.isEnabled(flag, unleashContext) ?? fallback);
    },
    areEnabled: ({ flags, context, fallback = false }: AreEnabledSyncParams): Promise<boolean[]> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.all(flags.map((flag) => Promise.resolve(client?.isEnabled(flag, unleashContext) ?? fallback)));
    },
    getConfig: <T>(params: GetConfigSyncParams<T>): Promise<T | undefined> => {
      return Promise.resolve(resolveConfig(client, params));
    },
    shutdown: (): Promise<void> => {
      client?.destroy();
      return Promise.resolve();
    },
  };
};
