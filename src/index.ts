import pino from 'pino';

import type {
  AreEnabledParams,
  AreEnabledSyncParams,
  FeatureManagementService,
  FeatureProvider,
  GetConfigParams,
  GetConfigSyncParams,
  IsEnabledParams,
  IsEnabledSyncParams,
} from './types';

/** Base provider with no-op defaults. Extend this to build a custom provider. */
export { baseProvider } from './providers/base';

/** Configuration options for the mock provider. */
export type { MockProviderConfig } from './providers/mock';
/** In-memory provider for testing. Returns flags from a static map. */
export { mockProvider } from './providers/mock';

/** Configuration options for the Statsig provider. */
export type { StatsigProviderConfig } from './providers/statsig';
/** Statsig provider. Evaluates flags using the Statsig SDK. */
export { statsigProvider } from './providers/statsig';

/** Configuration options for the Unleash provider. */
export type { UnleashProviderConfig } from './providers/unleash';
/** Unleash provider. Evaluates flags using the Unleash client. */
export { unleashProvider } from './providers/unleash';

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
} from './types';

const log = pino({ level: process.env.FEAT_GATE_LOG_LEVEL ?? 'warn' });

export const featureManagement = (provider: FeatureProvider): FeatureManagementService => {
  return {
    isEnabledSync: ({ flag, context, fallback = false }: IsEnabledSyncParams): boolean => {
      if (!provider.initialized) {
        log.warn({ flag }, 'FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return fallback;
      }
      try {
        return provider.isEnabledSync({ flag, context, fallback });
      } catch (error) {
        log.error({ error, flag }, 'FLAG_EVALUATION_FAILED');
        return fallback;
      }
    },
    areEnabledSync: ({ flags, context, fallback = false }: AreEnabledSyncParams): boolean[] => {
      if (!provider.initialized) {
        log.warn({ flags }, 'FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return flags.map(() => fallback);
      }
      try {
        return provider.areEnabledSync({ flags, context, fallback });
      } catch (error) {
        log.error({ error, flags }, 'FLAGS_EVALUATION_FAILED');
        return flags.map(() => fallback);
      }
    },
    getConfigSync: <T>({ key, context, fallback }: GetConfigSyncParams<T>): T | undefined => {
      if (!provider.initialized) {
        log.warn({ key }, 'CONFIG_READ_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return fallback;
      }
      try {
        return provider.getConfigSync({ key, context, fallback: fallback as T });
      } catch (error) {
        log.error({ error, key }, 'CONFIG_RETRIEVAL_FAILED');
        return fallback;
      }
    },
    isEnabled: async ({ flag, context, fallback = false }: IsEnabledParams): Promise<boolean> => {
      if (!provider.initialized) {
        log.warn({ flag }, 'FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return fallback;
      }
      try {
        return await provider.isEnabled({ flag, context, fallback });
      } catch (error) {
        log.error({ error, flag }, 'FLAG_EVALUATION_FAILED');
        return fallback;
      }
    },
    areEnabled: async ({ flags, context, fallback = false }: AreEnabledParams): Promise<boolean[]> => {
      if (!provider.initialized) {
        log.warn({ flags }, 'FLAG_CHECK_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return flags.map(() => fallback);
      }
      try {
        return await provider.areEnabled({ flags, context, fallback });
      } catch (error) {
        log.error({ error, flags }, 'FLAGS_EVALUATION_FAILED');
        return flags.map(() => fallback);
      }
    },
    getConfig: async <T>({ key, context, fallback }: GetConfigParams<T>): Promise<T | undefined> => {
      if (!provider.initialized) {
        log.warn({ key }, 'CONFIG_READ_SKIPPED_PROVIDER_NOT_INITIALIZED');
        return fallback;
      }
      try {
        return await provider.getConfig({ key, context, fallback: fallback as T });
      } catch (error) {
        log.error({ error, key }, 'CONFIG_RETRIEVAL_FAILED');
        return fallback;
      }
    },
    shutdown: (): Promise<void> => provider.shutdown(),
  };
};
