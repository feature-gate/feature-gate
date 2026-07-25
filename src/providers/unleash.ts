import { type IVariant, UnleashClient } from 'unleash-proxy-client';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from '../types';

export interface UnleashProviderConfig {
  appName: string;
  clientKey: string;
  environment?: string;
  refreshInterval?: number;
  url: string;
}

const mapFeatureContextToUnleashContext = (
  ctx?: FeatureContext,
): Record<string, string | undefined> => ({
  properties: JSON.stringify(ctx?.properties ?? {}),
  remoteAddress: ctx?.ip,
  sessionId: ctx?.sessionId,
  userId: ctx?.userId,
});

const resolveConfig = <T>(
  variant: IVariant | undefined,
  fallback: T | undefined,
): T | undefined => {
  if (!variant?.enabled || !variant.payload) return fallback;

  const { type, value } = variant.payload;
  try {
    if (type === 'json') return JSON.parse(value) as T;
    if (type === 'string' || type === 'csv') return String(value) as T;
    if (type === 'number') return Number(value) as T;
  } catch {
    return fallback;
  }

  return fallback;
};

export const unleashProvider = (config: UnleashProviderConfig): FeatureProvider => {
  const client = new UnleashClient({
    appName: config.appName,
    clientKey: config.clientKey,
    environment: config.environment ?? 'development',
    refreshInterval: config.refreshInterval ?? 15_000,
    url: config.url,
  });

  let initialized = false;

  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: (): Promise<void> => {
      return new Promise<void>((resolve, reject) => {
        const handleReady = () => {
          initialized = true;
          resolve();
        };

        const handleError = (error: Error) => {
          reject(error);
        };

        const timer = setTimeout(
          () => reject(new Error('Unleash initialization timeout')),
          30_000,
        );

        client.once('ready', () => {
          clearTimeout(timer);
          handleReady();
        });

        client.once('error', (error: Error) => {
          clearTimeout(timer);
          handleError(error);
        });

        client.start().catch(handleError);
      });
    },
    isEnabledSync: ({ flag, context, fallback = false }: IsEnabledSyncParams): boolean => {
      if (context) {
        client.updateContext(mapFeatureContextToUnleashContext(context));
      }
      return client.isEnabled(flag) ?? fallback;
    },
    areEnabledSync: ({ flags, context, fallback = false }: AreEnabledSyncParams): boolean[] => {
      if (context) {
        client.updateContext(mapFeatureContextToUnleashContext(context));
      }

      return flags.map((flag: string) => client.isEnabled(flag) ?? fallback);
    },
    getConfigSync: <T>({
      key,
      context,
      fallback,
    }: GetConfigSyncParams<T>): T | undefined => {
      if (context) {
        client.updateContext(mapFeatureContextToUnleashContext(context));
      }
      const variant = client.getVariant(key);
      return resolveConfig(variant, fallback);
    },
    isEnabled: async ({
      flag,
      context,
      fallback = false,
    }: IsEnabledSyncParams): Promise<boolean> => {
      if (context) {
        await client.updateContext(mapFeatureContextToUnleashContext(context));
      }
      return client.isEnabled(flag) ?? fallback;
    },
    areEnabled: async ({
      flags,
      context,
      fallback = false,
    }: AreEnabledSyncParams): Promise<boolean[]> => {
      if (context) {
        await client.updateContext(mapFeatureContextToUnleashContext(context));
      }

      return flags.map((flag: string) => client.isEnabled(flag) ?? fallback);
    },
    getConfig: async <T>({
      key,
      context,
      fallback,
    }: GetConfigSyncParams<T>): Promise<T | undefined> => {
      if (context) {
        await client.updateContext(mapFeatureContextToUnleashContext(context));
      }
      const variant = client.getVariant(key);
      return resolveConfig(variant, fallback);
    },
    updateContext: async (context: FeatureContext): Promise<void> => {
      await client.updateContext(mapFeatureContextToUnleashContext(context));
    },
    shutdown: async (): Promise<void> => {
      client.stop();
    },
  };
};
