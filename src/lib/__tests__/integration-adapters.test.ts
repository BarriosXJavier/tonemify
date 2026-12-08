import { describe, expect, test } from "bun:test";
import { listThemePlugins, registerThemePlugin } from "@/lib/integration-adapters";

describe("optional integration adapter contracts", () => {
  test("registers and disposes plugins deterministically", () => {
    const dispose = registerThemePlugin({ id: "test", name: "Test plugin" });
    expect(listThemePlugins().map((plugin) => plugin.id)).toContain("test");
    dispose();
    expect(listThemePlugins().map((plugin) => plugin.id)).not.toContain("test");
  });
});
