import type {
  AreEnabledSyncParams,
  FeatureProvider,
  GetConfigParams,
  GetConfigSyncParams,
  IsEnabledSyncParams,
} from "../types";

export interface BrowserStorageProviderConfig {
  configs?: Record<string, unknown>;
  flags?: Record<string, boolean>;
  namespace?: string;
}

interface Store {
  configs: Record<string, unknown>;
  flags: Record<string, boolean>;
}

const getStorage = (): Pick<Storage, "getItem" | "setItem"> => {
  try {
    if (typeof globalThis.localStorage !== "undefined") {
      return globalThis.localStorage;
    }
  } catch {
    void 0;
  }
  const memory: Record<string, string> = {};
  return {
    getItem: (key: string) => memory[key] ?? null,
    setItem: (key: string, value: string) => {
      memory[key] = value;
    },
  };
};

export const browserStorageProvider = (
  config: BrowserStorageProviderConfig = {}
): FeatureProvider => {
  const key = config.namespace ?? "feature-gate";
  const storage = getStorage();
  let initialized = false;

  const read = (): Store => {
    try {
      const raw = storage.getItem(key);
      if (raw) return JSON.parse(raw) as Store;
    } catch {
      void 0;
    }
    return { configs: {}, flags: {} };
  };

  return {
    get initialized(): boolean {
      return initialized;
    },
    initialize: (): Promise<void> => {
      if (storage.getItem(key) === null) {
        storage.setItem(
          key,
          JSON.stringify({
            configs: config.configs ?? {},
            flags: config.flags ?? {},
          })
        );
      }
      initialized = true;
      return Promise.resolve();
    },
    isEnabledSync: ({
      flag,
      fallback = false,
    }: IsEnabledSyncParams): boolean => {
      return read().flags[flag] ?? fallback;
    },
    areEnabledSync: ({
      flags,
      fallback = false,
    }: AreEnabledSyncParams): boolean[] => {
      const store = read();
      return flags.map((flag) => store.flags[flag] ?? fallback);
    },
    getConfigSync: <T>({
      key: configKey,
      fallback,
    }: GetConfigSyncParams<T>): T | undefined => {
      return (read().configs[configKey] as T) ?? fallback;
    },
    isEnabled: async ({
      flag,
      fallback = false,
    }: IsEnabledSyncParams): Promise<boolean> => {
      return read().flags[flag] ?? fallback;
    },
    areEnabled: async ({
      flags,
      fallback = false,
    }: AreEnabledSyncParams): Promise<boolean[]> => {
      const store = read();
      return flags.map((flag) => store.flags[flag] ?? fallback);
    },
    getConfig: async <T>({
      key: configKey,
      fallback,
    }: GetConfigParams<T>): Promise<T | undefined> => {
      return (read().configs[configKey] as T) ?? fallback;
    },
    updateContext: async (): Promise<void> => {
      return Promise.resolve();
    },
    shutdown: (): Promise<void> => {
      return Promise.resolve();
    },
  };
};
