import { v7 as uuidv7 } from 'uuid';

import { StatsigClient, type StatsigUser } from '@statsig/js-client';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from '../types';

export interface StatsigProviderConfig {
  clientKey: string;
  environment?: string;
}

const mapContextToStatsigUser = (ctx?: FeatureContext): StatsigUser => {
  return {
    custom: ctx?.properties,
    customIDs: ctx?.sessionId ? { sessionId: ctx.sessionId } : {},
    ip: ctx?.ip,
    userID: ctx?.userId ?? uuidv7(),
  };
};

export const statsigProvider = (config: StatsigProviderConfig): FeatureProvider => {
  const client = new StatsigClient(config.clientKey, {}, {
    environment: config.environment ? { tier: config.environment } : undefined,
  });
  let initialized = false;

  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: async (): Promise<void> => {
      await client.initializeAsync();
      initialized = true;
    },
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams): boolean => {
      client.updateUserSync(mapContextToStatsigUser(context));
      return client.checkGate(flag);
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      client.updateUserSync(mapContextToStatsigUser(context));
      return flags.map((flag: string): boolean => client.checkGate(flag));
    },
    getConfigSync: <T>({ key, context, fallback }: GetConfigSyncParams<T>): T | undefined => {
      client.updateUserSync(mapContextToStatsigUser(context));
      return (client.getDynamicConfig(key).value as T) ?? fallback;
    },
    isEnabled: async ({ flag, context }: IsEnabledSyncParams): Promise<boolean> => {
      await client.updateUserAsync(mapContextToStatsigUser(context));
      return client.checkGate(flag);
    },
    areEnabled: async ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      await client.updateUserAsync(mapContextToStatsigUser(context));
      return flags.map((flag: string): boolean => client.checkGate(flag));
    },
    getConfig: async <T>({
      key,
      context,
      fallback,
    }: GetConfigSyncParams<T>): Promise<T | undefined> => {
      await client.updateUserAsync(mapContextToStatsigUser(context));
      return (client.getDynamicConfig(key).value as T) ?? fallback;
    },
    updateContext: async (context: FeatureContext): Promise<void> => {
      await client.updateUserAsync(mapContextToStatsigUser(context));
    },
    shutdown: async (): Promise<void> => {
      await client.shutdown();
    },
  };
};
