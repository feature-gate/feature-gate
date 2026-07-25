import { vi } from "vitest";

import type { FeatureProvider } from "../../src/types";

export const featureProviderExample = ({
  initialized = true,
}: {
  initialized?: boolean;
} = {}): FeatureProvider => ({
  initialized,
  initialize: vi.fn().mockResolvedValue(undefined),
  shutdown: vi.fn().mockResolvedValue(undefined),
  isEnabledSync: vi.fn().mockReturnValue(false),
  areEnabledSync: vi.fn().mockReturnValue([]),
  getConfigSync: vi.fn().mockReturnValue(undefined),
  isEnabled: vi.fn().mockResolvedValue(false),
  areEnabled: vi.fn().mockResolvedValue([]),
  getConfig: vi.fn().mockResolvedValue(undefined),
  updateContext: vi.fn().mockResolvedValue(undefined),
});
