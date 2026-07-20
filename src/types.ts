export interface FeatureContext {
  environment?: string;
  ip?: string;
  properties?: Record<string, string>;
  sessionId?: string;
  userId?: string;
}

export interface GetServiceConfigSyncParams<T> {
  context?: FeatureContext;
  fallback?: T;
  key: string;
}

export interface IsEnabledSyncParams {
  context?: FeatureContext;
  flag: string;
}

export interface AreEnabledSyncParams {
  context?: FeatureContext;
  flags: string[];
}

export interface FeatureManagementService {
  isEnabledSync(params: IsEnabledSyncParams): boolean;
  areEnabledSync(params: AreEnabledSyncParams): boolean[];
  getConfigSync<T>(params: GetServiceConfigSyncParams<T>): T | undefined;
  isEnabled(params: IsEnabledSyncParams): Promise<boolean>;
  areEnabled(params: AreEnabledSyncParams): Promise<boolean[]>;
  getConfig<T>(params: GetServiceConfigSyncParams<T>): Promise<T | undefined>;
  shutdown(): Promise<void>;
}

export interface GetConfigSyncParams<T> {
  key: string;
  fallback: T;
  context?: FeatureContext;
}

export interface GetConfigsSyncParams<T> {
  keys: string[];
  fallback: T;
  context?: FeatureContext;
}

export interface FeatureProvider {
  readonly initialized: boolean;
  initialize(): Promise<void>;
  isEnabledSync(params: IsEnabledSyncParams): boolean;
  areEnabledSync(params: AreEnabledSyncParams): boolean[];
  getConfigSync<T>(params: GetConfigSyncParams<T>): T;
  getConfigsSync<T>(params: GetConfigsSyncParams<T>): T[];
  isEnabled(params: IsEnabledSyncParams): Promise<boolean>;
  areEnabled(params: AreEnabledSyncParams): Promise<boolean[]>;
  getConfig<T>(params: GetConfigSyncParams<T>): Promise<T>;
  getConfigs<T>(params: GetConfigsSyncParams<T>): Promise<T[]>;
  shutdown(): Promise<void>;
}
