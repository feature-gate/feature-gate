import { StatsigClient, type StatsigUser } from "@statsig/js-client";
import { v7 as uuidv7 } from "uuid";

import type {
  AreEnabledSyncParams,
  FeatureContext,
  FeatureProvider,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from "../types";

export interface StatsigProviderConfig {
  clientKey: string;
  environment?: string;
}

const mapContextToStatsigUser = (ctx?: FeatureContext): StatsigUser => {
  return {
    custom: ctx?.properties,
    customIDs: ctx?.sessionId ? { sessionId: ctx.sessionId } : {},
    ip: ctx?.ip,
    userID: ctx?.userId ?? uuidv7(),
  };
};

export const statsigProvider = (
  config: StatsigProviderConfig
): FeatureProvider => {
  const client = new StatsigClient(
    config.clientKey,
    {},
    {
      environment: config.environment
        ? { tier: config.environment }
        : undefined,
    }
  );
  let initialized = false;

  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: async (): Promise<void> => {
      await client.initializeAsync();
      initialized = true;
    },
    isEnabledSync: ({ flag }: IsEnabledSyncParams): boolean => {
      return client.checkGate(flag);
    },
    areEnabledSync: ({ flags }: AreEnabledSyncParams): boolean[] => {
      return flags.map((flag: string): boolean => client.checkGate(flag));
    },
    getConfigSync: <T>({
      key,
      fallback,
    }: GetConfigSyncParams<T>): T | undefined => {
      return (client.getDynamicConfig(key).value as T) ?? fallback;
    },
    isEnabled: async ({ flag }: IsEnabledSyncParams): Promise<boolean> => {
      return client.checkGate(flag);
    },
    areEnabled: async ({ flags }: AreEnabledSyncParams): Promise<boolean[]> => {
      return flags.map((flag: string): boolean => client.checkGate(flag));
    },
    getConfig: async <T>({
      key,
      fallback,
    }: GetConfigSyncParams<T>): Promise<T | undefined> => {
      return (client.getDynamicConfig(key).value as T) ?? fallback;
    },
    updateContext: async (context: FeatureContext): Promise<void> => {
      await client.updateUserAsync(mapContextToStatsigUser(context));
    },
    shutdown: async (): Promise<void> => {
      await client.shutdown();
    },
  };
};
