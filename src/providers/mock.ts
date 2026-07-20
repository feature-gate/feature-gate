import type { AreEnabledSyncParams, FeatureProvider, GetConfigSyncParams, IsEnabledSyncParams } from '../types';

export interface MockProviderConfig {
  configs?: Record<string, unknown>;
  flags?: Record<string, boolean>;
}

export const mockProvider = (config: MockProviderConfig = {}): FeatureProvider => {
  return {
    initialize: () => {
      return Promise.resolve();
    },
    isEnabledSync: ({ flag }: IsEnabledSyncParams) => {
      return config.flags?.[flag] ?? false;
    },
    areEnabledSync: ({ flags }: AreEnabledSyncParams): boolean[] => {
      return flags.map((flag) => config.flags?.[flag] ?? false);
    },
    getConfigSync: <T>({ key, fallback }: GetConfigSyncParams<T>): T => {
      return (config.configs?.[key] as T) ?? fallback;
    },
    isEnabled: async ({ flag }: IsEnabledSyncParams) => {
      return Promise.resolve(config.flags?.[flag] ?? false);
    },
    areEnabled: async ({ flags }: AreEnabledSyncParams): Promise<boolean[]> => {
      return Promise.resolve(flags.map((flag) => config.flags?.[flag] ?? false));
    },
    getConfig: async <T>({ key, fallback }: GetConfigSyncParams<T>): Promise<T> => {
      return Promise.resolve((config.configs?.[key] as T) ?? fallback);
    },
    shutdown: () => {
      return Promise.resolve();
    },
  };
};
