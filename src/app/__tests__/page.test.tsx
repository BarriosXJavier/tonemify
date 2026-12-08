import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import Home from "@/app/page";

describe("main editor route", () => {
  test("renders hero and theme editor shell without throwing", () => {
    const html = renderToString(React.createElement(Home));

    expect(html).toContain("Design a theme that feels like yours");
    expect(html).toContain('id="theme-generator"');
    expect(html).toContain("Import theme/color");
    expect(html).toContain("Convert Color");
    expect(html).toContain("Save theme");
    expect(html).toContain("Copy theme");
  });
});
