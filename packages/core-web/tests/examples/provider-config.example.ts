import { faker } from "@faker-js/faker";

import type { BrowserStorageProviderConfig } from "../../src/providers/browser-storage";
import type { MockProviderConfig } from "../../src/providers/mock";
import type { StatsigProviderConfig } from "../../src/providers/statsig";
import type { UnleashProviderConfig } from "../../src/providers/unleash";

export const flagsMapExample = ({
  flagName = faker.lorem.slug(2),
  enabled = faker.datatype.boolean(),
} = {}): Record<string, boolean> => ({
  [flagName]: enabled,
});

export const configsMapExample = ({
  configKey = faker.lorem.slug(2),
  value = faker.lorem.word(),
} = {}): Record<string, unknown> => ({
  [configKey]: value,
});

export const mockProviderConfigExample = ({
  flags = flagsMapExample(),
  configs = configsMapExample(),
}: MockProviderConfig = {}): MockProviderConfig => ({
  flags,
  configs,
});

export const browserStorageProviderConfigExample = ({
  flags = flagsMapExample(),
  configs = configsMapExample(),
  namespace = faker.lorem.slug(2),
}: BrowserStorageProviderConfig = {}): BrowserStorageProviderConfig => ({
  flags,
  configs,
  namespace,
});

export const statsigProviderConfigExample = ({
  clientKey = faker.string.alphanumeric(20),
  environment = faker.helpers.arrayElement([
    "development",
    "staging",
    "production",
  ]),
}: Partial<StatsigProviderConfig> = {}): StatsigProviderConfig => ({
  clientKey,
  environment,
});

export const unleashProviderConfigExample = ({
  appName = faker.lorem.slug(2),
  clientKey = faker.string.alphanumeric(20),
  environment = faker.helpers.arrayElement([
    "development",
    "staging",
    "production",
  ]),
  refreshInterval = faker.number.int({ min: 1000, max: 60000 }),
  url = faker.internet.url(),
}: Partial<UnleashProviderConfig> = {}): UnleashProviderConfig => ({
  appName,
  clientKey,
  environment,
  refreshInterval,
  url,
});
