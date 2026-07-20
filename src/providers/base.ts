import type { FeatureProvider } from '../types';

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

  async isEnabled(): Promise<boolean> {
    throw new Error('FeatureProvider: "isEnabled" is not implemented');
  },

  async areEnabled(): Promise<boolean[]> {
    throw new Error('FeatureProvider: "areEnabled" is not implemented');
  },

  async getConfig<T>(): Promise<T> {
    throw new Error('FeatureProvider: "getConfig" is not implemented');
  },

  async getConfigs<T>(): Promise<T[]> {
    throw new Error('FeatureProvider: "getConfigs" is not implemented');
  },
};
