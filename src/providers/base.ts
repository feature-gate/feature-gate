import type { FeatureProvider, GetConfigSyncParams, IsEnabledSyncParams, AreEnabledSyncParams } from '../types';

type MutableProvider = FeatureProvider & { initialized: boolean };

export const baseProvider: FeatureProvider = {
  initialized: false,

  async initialize(): Promise<void> {
    (this as MutableProvider).initialized = true;
  },

  async shutdown(): Promise<void> {},

  isEnabledSync(): boolean {
    throw new Error('FeatureProvider: "isEnabledSync" is not implemented');
  },

  areEnabledSync(): boolean[] {
    throw new Error('FeatureProvider: "areEnabledSync" is not implemented');
  },

  getConfigSync<T>(): T {
    throw new Error('FeatureProvider: "getConfigSync" is not implemented');
  },

  getConfigsSync<T>(): T[] {
    throw new Error('FeatureProvider: "getConfigsSync" is not implemented');
  },

  async isEnabled(_params: IsEnabledSyncParams): Promise<boolean> {
    throw new Error('FeatureProvider: "isEnabled" is not implemented');
  },

  async areEnabled(_params: AreEnabledSyncParams): Promise<boolean[]> {
    throw new Error('FeatureProvider: "areEnabled" is not implemented');
  },

  async getConfig<T>(_params: GetConfigSyncParams<T>): Promise<T> {
    throw new Error('FeatureProvider: "getConfig" is not implemented');
  },
};
