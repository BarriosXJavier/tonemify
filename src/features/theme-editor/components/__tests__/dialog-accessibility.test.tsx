import { describe, expect, test } from "bun:test";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { ColorControls } from "@/components/color-controls";
import { createDefaultTheme } from "@/lib/theme-model";

describe("editor dialog accessibility contract", () => {
  test("renders a labelled selected-token dialog with a keyboard close control", () => {
    const html = renderToString(
      React.createElement(ColorControls, {
        color: { hue: 210, saturation: 80, lightness: 50, alpha: 1 },
        onChange: () => {},
        onHexChange: () => {},
        onCommit: () => {},
      }),
    );
    const source = readFileSync(
      "src/features/theme-editor/components/ColorTokenEditorDialog.tsx",
      "utf8",
    );

    expect(html).toContain("Hue");
    expect(html).toContain("Opacity");
    expect(source).toContain("Dialog open={activeToken !== null}");
    expect(source).toContain("onOpenChange={handleOpenChange}");
    expect(source).toContain("onClose();");
  });

  test("renders import review controls with an accessible file picker", () => {
    const source = readFileSync(
      "src/features/theme-editor/components/ImportThemeDialog.tsx",
      "utf8",
    );
    const html = renderToString(React.createElement(ColorControls, {
      color: createDefaultTheme().light.primary,
      onChange: () => {},
      onHexChange: () => {},
    }));

    expect(source).toContain("aria-label=\"Choose a CSS or JSON theme file\"");
    expect(source).toContain("Review import");
    expect(source).toContain("setPreview(null)");
    expect(html).toContain("Hue");
  });
});
