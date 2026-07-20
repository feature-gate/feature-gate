import Statsig, { type StatsigUser } from 'statsig-node';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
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
  return {
    initialize: async () => {
      await Statsig.initialize(config.serverSecret, {
        environment: { tier: config.environment ?? 'development' },
      });
    },
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams) => {
      try {
        const statsigUser = mapContextToStatsigUser(context);
        return Statsig.checkGate(statsigUser, flag);
      } catch {
        return false;
      }
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      const statsigUser = mapContextToStatsigUser(context);
      return flags.map((flag: string) => {
        try {
          return Statsig.checkGate(statsigUser, flag);
        } catch {
          return false;
        }
      });
    },
    getConfigSync: <T>({ key, context, fallback }: GetConfigSyncParams<T>): T => {
      try {
        const statsigUser = mapContextToStatsigUser(context);
        return (Statsig.getConfig(statsigUser, key).value as T) ?? fallback;
      } catch {
        return fallback;
      }
    },
    isEnabled: async ({ flag, context }: IsEnabledSyncParams) => {
      try {
        const statsigUser = mapContextToStatsigUser(context);
        return Promise.resolve(Statsig.checkGate(statsigUser, flag));
      } catch {
        return Promise.resolve(false);
      }
    },
    areEnabled: async ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      const statsigUser = mapContextToStatsigUser(context);
      return Promise.all(
        flags.map(async (flag: string) => {
          try {
            return Promise.resolve(Statsig.checkGate(statsigUser, flag));
          } catch {
            return Promise.resolve(false);
          }
        }),
      );
    },
    getConfig: <T>({ key, context, fallback }: GetConfigSyncParams<T>): Promise<T> => {
      try {
        const statsigUser = mapContextToStatsigUser(context);
        return Promise.resolve((Statsig.getConfig(statsigUser, key).value as T) ?? fallback);
      } catch {
        return Promise.resolve(fallback);
      }
    },
    shutdown: () => {
      Statsig.shutdown();
      return Promise.resolve();
    },
  };
};
