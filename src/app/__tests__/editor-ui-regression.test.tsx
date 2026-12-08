import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import ThemeGenerator from "@/components/theme-generator";
import ThemePreview from "@/components/theme-preview";

describe("decomposed editor UI regression contract", () => {
  test("keeps the mobile token and selected-editor affordances present", () => {
    const html = renderToString(React.createElement(ThemeGenerator));

    expect(html).toContain("Search by name or purpose");
    expect(html).toContain("Edit primary color token");
    expect(html).toContain("grid-cols-1 sm:grid-cols-2");
    expect(html).toContain("sm:grid-cols-2");
  });

  test("keeps the component-state gallery in the preview shell", () => {
    const html = renderToString(React.createElement(ThemePreview, { showPreview: true }));

    expect(html).toContain("Component States");
    expect(html).toContain("Loading");
    expect(html).toContain("Form states");
    expect(html).toContain("Preview theme mode");
    expect(html).toContain("data-preview-mode=\"light\"");
  });
});
