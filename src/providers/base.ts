import type { FeatureProvider, GetConfigSyncParams, IsEnabledSyncParams, AreEnabledSyncParams } from '../types';

export const baseProvider: FeatureProvider = {
  initialized: false,
  initialize: async (): Promise<void> => {},
  shutdown: async (): Promise<void> => {},
  isEnabledSync: (): boolean => {
    throw new Error('FeatureProvider: "isEnabledSync" is not implemented');
  },
  areEnabledSync: (): boolean[] => {
    throw new Error('FeatureProvider: "areEnabledSync" is not implemented');
  },
  getConfigSync: <T>(): T => {
    throw new Error('FeatureProvider: "getConfigSync" is not implemented');
  },
  isEnabled: async (params: IsEnabledSyncParams): Promise<boolean> => {
    throw new Error('FeatureProvider: "isEnabled" is not implemented');
  },
  areEnabled: async (params: AreEnabledSyncParams): Promise<boolean[]> => {
    throw new Error('FeatureProvider: "areEnabled" is not implemented');
  },
  getConfig: async <T>(params: GetConfigSyncParams<T>): Promise<T> => {
    throw new Error('FeatureProvider: "getConfig" is not implemented');
  },
};
