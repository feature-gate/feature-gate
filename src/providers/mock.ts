import type {
  AreEnabledSyncParams,
  FeatureProvider,
  GetConfigParams,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from "../types";

export interface MockProviderConfig {
  configs?: Record<string, unknown>;
  flags?: Record<string, boolean>;
}

export const mockProvider = (
  config: MockProviderConfig = {}
): FeatureProvider => {
  let initialized = false;
  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: (): Promise<void> => {
      initialized = true;
      return Promise.resolve();
    },
    isEnabledSync: ({ flag, fallback = false }: IsEnabledSyncParams) => {
      return config.flags?.[flag] ?? fallback;
    },
    areEnabledSync: ({
      flags,
      fallback = false,
    }: AreEnabledSyncParams): boolean[] => {
      return flags.map((flag) => config.flags?.[flag] ?? fallback);
    },
    getConfigSync: <T>({
      key,
      fallback,
    }: GetConfigSyncParams<T>): T | undefined => {
      return (config.configs?.[key] as T) ?? fallback;
    },
    isEnabled: async ({ flag, fallback = false }: IsEnabledSyncParams) => {
      return Promise.resolve(config.flags?.[flag] ?? fallback);
    },
    areEnabled: async ({
      flags,
      fallback = false,
    }: AreEnabledSyncParams): Promise<boolean[]> => {
      return Promise.resolve(
        flags.map((flag) => config.flags?.[flag] ?? fallback)
      );
    },
    getConfig: async <T>({
      key,
      fallback,
    }: GetConfigParams<T>): Promise<T | undefined> => {
      return Promise.resolve((config.configs?.[key] as T) ?? fallback);
    },
    updateContext: async (): Promise<void> => {
      return Promise.resolve();
    },
    shutdown: () => {
      return Promise.resolve();
    },
  };
};
