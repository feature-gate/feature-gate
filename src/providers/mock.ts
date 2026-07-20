import type {
  AreEnabledSyncParams,
  FeatureProvider,
  GetConfigsSyncParams,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from '../types';

export interface MockProviderConfig {
  configs?: Record<string, unknown>;
  flags?: Record<string, boolean>;
}

export const mockProvider = (config: MockProviderConfig = {}): FeatureProvider => {
  let initialized = false;
  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: (): Promise<void> => {
      initialized = true;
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
    getConfigsSync: <T>({ keys, fallback }: GetConfigsSyncParams<T>): T[] => {
      return keys.map((key: string) => (config.configs?.[key] as T) ?? fallback);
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
    getConfigs: async <T>({ keys, fallback }: GetConfigsSyncParams<T>): Promise<T[]> => {
      return Promise.resolve(keys.map((key: string) => (config.configs?.[key] as T) ?? fallback));
    },
    shutdown: () => {
      return Promise.resolve();
    },
  };
};
