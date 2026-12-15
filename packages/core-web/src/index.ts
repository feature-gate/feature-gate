import type {
  AreEnabledParams,
  AreEnabledSyncParams,
  FeatureContext,
  FeatureManagementService,
  FeatureProvider,
  GetConfigParams,
  GetConfigSyncParams,
  IsEnabledParams,
  IsEnabledSyncParams,
} from "./types";

/** Base provider with no-op defaults. Extend this to build a custom provider. */
export { baseProvider } from "./providers/base";

/** Configuration options for the browser storage provider. */
export type { BrowserStorageProviderConfig } from "./providers/browser-storage";
/** Browser storage provider. Reads and writes flags/configs to localStorage. */
export { browserStorageProvider } from "./providers/browser-storage";

/** Configuration options for the mock provider. */
export type { MockProviderConfig } from "./providers/mock";
/** In-memory provider for testing. Returns flags from a static map. */
export { mockProvider } from "./providers/mock";

/** Configuration options for the Statsig provider. */
export type { StatsigProviderConfig } from "./providers/statsig";
/** Statsig provider. Evaluates flags using the Statsig SDK. */
export { statsigProvider } from "./providers/statsig";

/** Configuration options for the Unleash provider. */
export type { UnleashProviderConfig } from "./providers/unleash";
/** Unleash provider. Evaluates flags using the Unleash client. */
export { unleashProvider } from "./providers/unleash";

export type {
  AreEnabledParams,
  AreEnabledSyncParams,
  FeatureContext,
  FeatureManagementService,
  FeatureProvider,
  GetConfigParams,
  GetConfigSyncParams,
  IsEnabledParams,
  IsEnabledSyncParams,
} from "./types";

export const featureManagement = (
  provider: FeatureProvider
): FeatureManagementService => {
  return {
    isEnabledSync: ({
      flag,
      fallback = false,
    }: IsEnabledSyncParams): boolean => {
      if (!provider.initialized) {
        console.warn("FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED", { flag });
        return fallback;
      }
      try {
        return provider.isEnabledSync({ flag, fallback });
      } catch (error) {
        console.error("FLAG_EVALUATION_FAILED", { error, flag });
        return fallback;
      }
    },
    areEnabledSync: ({
      flags,
      fallback = false,
    }: AreEnabledSyncParams): boolean[] => {
      if (!provider.initialized) {
        console.warn("FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED", { flags });
        return flags.map(() => fallback);
      }
      try {
        return provider.areEnabledSync({ flags, fallback });
      } catch (error) {
        console.error("FLAGS_EVALUATION_FAILED", { error, flags });
        return flags.map(() => fallback);
      }
    },
    getConfigSync: <T>({
      key,
      fallback,
    }: GetConfigSyncParams<T>): T | undefined => {
      if (!provider.initialized) {
        console.warn("CONFIG_READ_SKIPPED_PROVIDER_NOT_INITIALIZED", { key });
        return fallback;
      }
      try {
        return provider.getConfigSync({ key, fallback: fallback as T });
      } catch (error) {
        console.error("CONFIG_RETRIEVAL_FAILED", { error, key });
        return fallback;
      }
    },
    isEnabled: async ({
      flag,
      fallback = false,
    }: IsEnabledParams): Promise<boolean> => {
      if (!provider.initialized) {
        console.warn("FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED", { flag });
        return fallback;
      }
      try {
        return await provider.isEnabled({ flag, fallback });
      } catch (error) {
        console.error("FLAG_EVALUATION_FAILED", { error, flag });
        return fallback;
      }
    },
    areEnabled: async ({
      flags,
      fallback = false,
    }: AreEnabledParams): Promise<boolean[]> => {
      if (!provider.initialized) {
        console.warn("FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED", { flags });
        return flags.map(() => fallback);
      }
      try {
        return await provider.areEnabled({ flags, fallback });
      } catch (error) {
        console.error("FLAGS_EVALUATION_FAILED", { error, flags });
        return flags.map(() => fallback);
      }
    },
    getConfig: async <T>({
      key,
      fallback,
    }: GetConfigParams<T>): Promise<T | undefined> => {
      if (!provider.initialized) {
        console.warn("CONFIG_READ_SKIPPED_PROVIDER_NOT_INITIALIZED", { key });
        return fallback;
      }
      try {
        return await provider.getConfig({ key, fallback: fallback as T });
      } catch (error) {
        console.error("CONFIG_RETRIEVAL_FAILED", { error, key });
        return fallback;
      }
    },
    updateContext: (context: FeatureContext): Promise<void> => {
      return provider.updateContext(context);
    },
    shutdown: (): Promise<void> => provider.shutdown(),
  };
};
