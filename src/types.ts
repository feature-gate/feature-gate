export interface FeatureContext {
  environment?: string;
  ip?: string;
  properties?: Record<string, string>;
  sessionId?: string;
  userId?: string;
}

export interface GetConfigSyncParams<T> {
  context?: FeatureContext;
  fallback?: T;
  key: string;
}

export interface GetConfigParams<T> {
  context?: FeatureContext;
  fallback?: T;
  key: string;
}

export interface IsEnabledSyncParams {
  context?: FeatureContext;
  fallback?: boolean;
  flag: string;
}

export interface IsEnabledParams {
  context?: FeatureContext;
  fallback?: boolean;
  flag: string;
}

export interface AreEnabledSyncParams {
  context?: FeatureContext;
  fallback?: boolean;
  flags: string[];
}

export interface AreEnabledParams {
  context?: FeatureContext;
  fallback?: boolean;
  flags: string[];
}

export interface FeatureManagementService {
  isEnabledSync(params: IsEnabledSyncParams): boolean;
  areEnabledSync(params: AreEnabledSyncParams): boolean[];
  getConfigSync<T>(params: GetConfigSyncParams<T>): T | undefined;
  isEnabled(params: IsEnabledParams): Promise<boolean>;
  areEnabled(params: AreEnabledParams): Promise<boolean[]>;
  getConfig<T>(params: GetConfigParams<T>): Promise<T | undefined>;
  updateContext(context: FeatureContext): Promise<void>;
  shutdown(): Promise<void>;
}

export interface FeatureProvider {
  readonly initialized: boolean;
  initialize(): Promise<void>;
  isEnabledSync(params: IsEnabledSyncParams): boolean;
  areEnabledSync(params: AreEnabledSyncParams): boolean[];
  getConfigSync<T>(params: GetConfigSyncParams<T>): T | undefined;
  isEnabled(params: IsEnabledParams): Promise<boolean>;
  areEnabled(params: AreEnabledParams): Promise<boolean[]>;
  getConfig<T>(params: GetConfigParams<T>): Promise<T | undefined>;
  updateContext(context: FeatureContext): Promise<void>;
  shutdown(): Promise<void>;
}