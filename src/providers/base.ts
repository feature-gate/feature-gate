import type { FeatureProvider } from "../types";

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

  getConfigSync<T>(): T | undefined {
    throw new Error('FeatureProvider: "getConfigSync" is not implemented');
  },

  async isEnabled(): Promise<boolean> {
    throw new Error('FeatureProvider: "isEnabled" is not implemented');
  },

  async areEnabled(): Promise<boolean[]> {
    throw new Error('FeatureProvider: "areEnabled" is not implemented');
  },

  async getConfig<T>(): Promise<T | undefined> {
    throw new Error('FeatureProvider: "getConfig" is not implemented');
  },

  async updateContext(): Promise<void> {
    throw new Error('FeatureProvider: "updateContext" is not implemented');
  },
};
