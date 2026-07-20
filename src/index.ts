export interface FeatureGate {
  key: string;
  enabled: boolean;
}

export function createGate(key: string, enabled = false): FeatureGate {
  return { key, enabled };
}

export function isEnabled(gate: FeatureGate): boolean {
  return gate.enabled;
}
