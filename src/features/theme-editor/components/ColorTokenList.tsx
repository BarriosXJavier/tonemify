"use client";

import React, { memo } from "react";
import { ArrowDown } from "lucide-react";
import { ThemeTokenValues } from "@/lib/theme-model";
import { ColorFormat } from "@/lib/types";
import { ColorTokenCard } from "./ColorTokenCard";

interface ColorTokenListProps {
  colors: ThemeTokenValues;
  colorFormat: ColorFormat;
  includeAlpha: boolean;
  onSelectToken: (token: string) => void;
}

export const ColorTokenList = memo(function ColorTokenList({
  colors,
  colorFormat,
  includeAlpha,
  onSelectToken,
}: ColorTokenListProps) {
  return (
    <>
      <div className="flex flex-col items-center space-y-2">
        <p className="text-foreground">You can click on a color to adjust</p>
        <ArrowDown className="animate-bounce" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {Object.entries(colors).map(([name, config]) => (
          <ColorTokenCard
            key={name}
            name={name}
            hue={config.hue}
            saturation={config.saturation}
            lightness={config.lightness}
            alpha={config.alpha ?? 1}
            colorFormat={colorFormat}
            includeAlpha={includeAlpha}
            onSelect={onSelectToken}
          />
        ))}
      </div>
    </>
  );
});
