import type { AreEnabledParams, FeatureProvider, GetConfigParams, IsEnabledParams } from '../types';

export interface MockProviderConfig {
  configs?: Record<string, unknown>;
  flags?: Record<string, boolean>;
}

export const mockProvider = (config: MockProviderConfig = {}): FeatureProvider => {
  return {
    getConfig: <T>({ key, fallback }: GetConfigParams<T>): T => {
      return (config.configs?.[key] as T) ?? fallback;
    },
    initialize: () => {
      return Promise.resolve();
    },
    isEnabledSync: ({ flag }: IsEnabledParams) => {
      return config.flags?.[flag] ?? false;
    },
    areEnabledSync: ({ flags }: AreEnabledParams): boolean[] => {
      return flags.map((flag) => config.flags?.[flag] ?? false);
    },
    shutdown: () => {
      return Promise.resolve();
    },
  };
};
