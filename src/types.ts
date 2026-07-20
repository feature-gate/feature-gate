export interface FeatureContext {
  environment?: string;
  ip?: string;
  properties?: Record<string, string>;
  sessionId?: string;
  userId?: string;
}

export interface GetServiceConfigParams<T> {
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
  getConfig<T>(params: GetServiceConfigParams<T>): T | undefined;
  shutdown(): Promise<void>;
}

export interface GetConfigSyncParams<T> {
  key: string;
  fallback: T;
  context?: FeatureContext;
}

export interface FeatureProvider {
  initialize(): Promise<void>;
  isEnabledSync(params: IsEnabledSyncParams): boolean;
  areEnabledSync(params: AreEnabledSyncParams): boolean[];
  getConfigSync<T>(params: GetConfigSyncParams<T>): T;
  shutdown(): Promise<void>;
}
