import { faker } from '@faker-js/faker';

import type {
  AreEnabledSyncParams,
  FeatureContext,
  GetServiceConfigSyncParams,
  IsEnabledSyncParams,
} from '../../src/types';

export const featureContextExample = ({
  environment = faker.helpers.arrayElement(['development', 'staging', 'production']),
  ip = faker.internet.ip(),
  properties = { [faker.word.noun()]: faker.word.adjective() },
  sessionId = faker.string.uuid(),
  userId = faker.string.uuid(),
} = {}): FeatureContext => ({ environment, ip, properties, sessionId, userId });

export const isEnabledParamsExample = ({
  flag = faker.word.noun(),
  context = featureContextExample(),
} = {}): IsEnabledSyncParams => ({ flag, context });

export const areEnabledParamsExample = ({
  flags = [faker.word.noun(), faker.word.noun()],
  context = featureContextExample(),
} = {}): AreEnabledSyncParams => ({ flags, context });

export const getConfigParamsExample = <T>({
  key = faker.word.noun(),
  fallback = faker.word.adjective() as T,
  context = featureContextExample(),
} = {}): GetServiceConfigSyncParams<T> => ({ key, fallback, context });
