import { describe, it, expect } from "vitest";
import { hello } from "../src/index.js";

describe("hello", () => {
  it("returns the greeting string", () => {
    expect(hello()).toBe("Hello from @feature-gate/core-web");
  });
});
