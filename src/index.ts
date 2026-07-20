import pino from 'pino';

import type {
  AreEnabledSyncParams,
  FeatureManagementService,
  FeatureProvider,
  GetServiceConfigSyncParams,
  IsEnabledSyncParams,
} from './types';

export { baseProvider } from './providers/base';
export type { MockProviderConfig } from './providers/mock';
export { mockProvider } from './providers/mock';

export type {
  AreEnabledSyncParams as AreEnabledParams,
  FeatureContext,
  FeatureManagementService,
  FeatureProvider,
  GetConfigSyncParams as GetConfigParams,
  GetServiceConfigSyncParams as GetServiceConfigParams,
  IsEnabledSyncParams as IsEnabledParams,
} from './types';

const log = pino({ level: 'error' });

export const featureManagement = async (provider: FeatureProvider): Promise<FeatureManagementService> => {
  let ready = false;

  try {
    await provider.initialize();
    ready = true;
  } catch (error) {
    log.error({ error }, 'INITIALIZATION_FAILED');
  }

  return {
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams) => {
      if (!ready) return false;
      try {
        return provider.isEnabledSync({ flag, context });
      } catch (error) {
        log.error({ error, flag }, 'FLAG_EVALUATION_FAILED');
        return false;
      }
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      if (!ready) return flags.map(() => false);
      try {
        return provider.areEnabledSync({ flags, context });
      } catch (error) {
        log.error({ error, flags }, 'FLAGS_EVALUATION_FAILED');
        return flags.map(() => false);
      }
    },
    getConfigSync: <T>({ key, context, fallback }: GetServiceConfigSyncParams<T>): T | undefined => {
      if (!ready) return fallback;
      try {
        return provider.getConfigSync({ key, context, fallback: fallback as T });
      } catch (error) {
        log.error({ error, key }, 'CONFIG_RETRIEVAL_FAILED');
        return fallback;
      }
    },
    isEnabled: async ({ flag, context }: IsEnabledSyncParams) => {
      if (!ready) return Promise.resolve(false);
      try {
        return await provider.isEnabled({ flag, context });
      } catch (error) {
        log.error({ error, flag }, 'FLAG_EVALUATION_FAILED');
        return Promise.resolve(false);
      }
    },
    areEnabled: async ({ flags, context }: AreEnabledSyncParams): Promise<boolean[]> => {
      if (!ready) return Promise.resolve(flags.map(() => false));
      try {
        return await provider.areEnabled({ flags, context });
      } catch (error) {
        log.error({ error, flags }, 'FLAGS_EVALUATION_FAILED');
        return Promise.resolve(flags.map(() => false));
      }
    },
    getConfig: async <T>({ key, context, fallback }: GetServiceConfigSyncParams<T>): Promise<T | undefined> => {
      if (!ready) return Promise.resolve(fallback);
      try {
        return await provider.getConfig({ key, context, fallback: fallback as T });
      } catch (error) {
        log.error({ error, key }, 'CONFIG_RETRIEVAL_FAILED');
        return Promise.resolve(fallback);
      }
    },
    shutdown: () => provider.shutdown(),
  };
};
