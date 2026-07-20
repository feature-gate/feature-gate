import type {
  AreEnabledSyncParams,
  FeatureManagementService,
  FeatureProvider,
  GetServiceConfigSyncParams,
  IsEnabledSyncParams,
} from './types';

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

export const featureManagement = async (provider: FeatureProvider): Promise<FeatureManagementService> => {
  let ready = false;

  try {
    await provider.initialize();
    ready = true;
  } catch (error) {
    console.error('INITIALIZATION_FAILED', error);
  }

  return {
    isEnabledSync: ({ flag, context }: IsEnabledSyncParams) => {
      if (!ready) return false;
      try {
        return provider.isEnabledSync({ flag, context });
      } catch (error) {
        console.error('FLAG_EVALUATION_FAILED', error, { flag });
        return false;
      }
    },
    areEnabledSync: ({ flags, context }: AreEnabledSyncParams): boolean[] => {
      if (!ready) return flags.map(() => false);
      try {
        return provider.areEnabledSync({ flags, context });
      } catch (error) {
        console.error('FLAGS_EVALUATION_FAILED', error, { flags });
        return flags.map(() => false);
      }
    },
    getConfigSync: <T>({ key, context, fallback }: GetServiceConfigSyncParams<T>): T | undefined => {
      if (!ready) return fallback;
      try {
        return provider.getConfigSync({ key, context, fallback: fallback as T });
      } catch (error) {
        console.error('CONFIG_RETRIEVAL_FAILED', error, { key });
        return fallback;
      }
    },
    isEnabled: async ({ flag, context }: IsEnabledSyncParams) => {
      if (!ready) return Promise.resolve(false);
      try {
        return await provider.isEnabled({ flag, context });
      } catch (error) {
        console.error('FLAG_EVALUATION_FAILED', error, { flag });
        return Promise.resolve(false);
      }
    },
    shutdown: () => provider.shutdown(),
  };
};
