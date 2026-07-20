import Statsig, { type StatsigUser } from 'statsig-node';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
  GetConfigsSyncParams,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from '../types';

export interface StatsigProviderConfig {
  environment?: string;
  serverSecret: string;
}

const mapContextToStatsigUser = (ctx?: FeatureContext): StatsigUser => {
  return {
    custom: ctx?.properties,
    customIDs: ctx?.sessionId ? { sessionId: ctx.sessionId } : {},
    ip: ctx?.ip,
    userID: ctx?.userId,
  };
};

export const statsigProvider = (config: StatsigProviderConfig): FeatureProvider => {
  let initialized = false;
  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: async (): Promise<void> => {
      await Statsig.initialize(config.serverSecret, {
        environment: { tier: config.environment ?? 'development' },
      });
      initialized = true;
    },
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams): boolean => {
      const statsigUser = mapContextToStatsigUser(context);
      return Statsig.checkGate(statsigUser, flag);
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      const statsigUser = mapContextToStatsigUser(context);
      return flags.map((flag: string): boolean => Statsig.checkGate(statsigUser, flag));
    },
    getConfigSync: <T>({ key, context, fallback }: GetConfigSyncParams<T>): T => {
      const statsigUser = mapContextToStatsigUser(context);
      return (Statsig.getConfig(statsigUser, key).value as T) ?? fallback;
    },
    getConfigsSync: <T>({ keys, context, fallback }: GetConfigsSyncParams<T>): T[] => {
      const statsigUser = mapContextToStatsigUser(context);
      return keys.map((key: string) => (Statsig.getConfig(statsigUser, key).value as T) ?? fallback);
    },
    isEnabled: async ({ flag, context }: IsEnabledSyncParams): Promise<boolean> => {
      const statsigUser = mapContextToStatsigUser(context);
      return Promise.resolve(Statsig.checkGate(statsigUser, flag));
    },
    areEnabled: async ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      const statsigUser = mapContextToStatsigUser(context);
      return Promise.all(
        flags.map(async (flag: string): Promise<boolean> => {
          return await Promise.resolve(Statsig.checkGate(statsigUser, flag));
        }),
      );
    },
    getConfig: <T>({ key, context, fallback }: GetConfigSyncParams<T>): Promise<T> => {
      const statsigUser = mapContextToStatsigUser(context);
      return Promise.resolve((Statsig.getConfig(statsigUser, key).value as T) ?? fallback);
    },
    getConfigs: <T>({ keys, context, fallback }: GetConfigsSyncParams<T>): Promise<T[]> => {
      const statsigUser = mapContextToStatsigUser(context);
      return Promise.resolve(keys.map((key: string) => (Statsig.getConfig(statsigUser, key).value as T) ?? fallback));
    },
    shutdown: (): Promise<void> => {
      Statsig.shutdown();
      return Promise.resolve();
    },
  };
};
