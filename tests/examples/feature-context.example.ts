import { faker } from "@faker-js/faker";

import type { FeatureContext } from "../../src/types";

export const featureContextExample = ({
  environment = faker.helpers.arrayElement([
    "development",
    "staging",
    "production",
  ]),
  ip = faker.internet.ip(),
  properties = {
    plan: faker.helpers.arrayElement(["free", "pro", "enterprise"]),
  },
  sessionId = faker.string.uuid(),
  userId = faker.string.uuid(),
}: Partial<FeatureContext> = {}): FeatureContext => ({
  environment,
  ip,
  properties,
  sessionId,
  userId,
});
