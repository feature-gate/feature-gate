import { Context, Unleash } from 'unleash-client';

import {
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

export const unleashProvider = (config: UnleashProviderConfig): FeatureProvider => {
  let client: Unleash | null = null;

  return {
    initialize: () => {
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
          resolve();
        });

        client.once('error', (err: Error) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    },
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams) => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return client?.isEnabled(flag, unleashContext) ?? false;
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      const unleashContext = mapFeatureContextToUnleashContext(context);

      return flags.map((flag: string) => client?.isEnabled(flag, unleashContext) ?? false);
    },
    getConfigSync: <T>({ key, context, fallback }: GetConfigSyncParams<T>): T => {
      if (!client) return fallback;

      const variant = client.getVariant(key, mapFeatureContextToUnleashContext(context));

      if (variant?.enabled && variant.payload) {
        const { type, value } = variant.payload;
        try {
          if (type === 'json') return JSON.parse(value) as T;
          if (type === 'string') return String(value) as T;
          if (type === 'number') return Number(value) as T;
        } catch (error) {
          console.error('Failed to parse Unleash variant payload', error, { key });
        }
      }

      return fallback;
    },
    isEnabled: ({ flag, context }: IsEnabledSyncParams): Promise<boolean> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.resolve(client?.isEnabled(flag, unleashContext) ?? false);
    },
    areEnabled: ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      const unleashContext = mapFeatureContextToUnleashContext(context);
      return Promise.all(flags.map((flag) => Promise.resolve(client?.isEnabled(flag, unleashContext) ?? false)));
    },
    getConfig: <T>({ key, context, fallback }: GetConfigSyncParams<T>): Promise<T> => {
      if (!client) return Promise.resolve(fallback);

      const variant = client.getVariant(key, mapFeatureContextToUnleashContext(context));

      if (variant?.enabled && variant.payload) {
        const { type, value } = variant.payload;
        try {
          if (type === 'json') return Promise.resolve(JSON.parse(value) as T);
          if (type === 'string') return Promise.resolve(String(value) as T);
          if (type === 'number') return Promise.resolve(Number(value) as T);
        } catch (error) {
          console.error('Failed to parse Unleash variant payload', error, { key });
        }
      }

      return Promise.resolve(fallback);
    },
    shutdown: () => {
      client?.destroy();
      return Promise.resolve();
    },
  };
};
