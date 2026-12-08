"use client";

import React, { memo, useMemo, useState } from "react";
import { ArrowDown } from "lucide-react";
import { ThemeTokenValues } from "@/lib/theme-model";
import {
  THEME_TOKEN_DEFINITIONS,
  TOKEN_GROUP_DEFINITIONS,
} from "@/lib/theme-tokens";
import { ColorFormat } from "@/lib/types";
import { Input } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();

  const groupedTokens = useMemo(() => {
    const visibleDefinitions = THEME_TOKEN_DEFINITIONS.filter((definition) => {
      const config = colors[definition.key];
      if (!config) return false;
      if (!normalizedQuery) return true;
      return `${definition.label} ${definition.key} ${definition.description}`
        .toLowerCase()
        .includes(normalizedQuery);
    });

    return TOKEN_GROUP_DEFINITIONS.map((group) => ({
      ...group,
      tokens: visibleDefinitions.filter((definition) => definition.group === group.id),
    })).filter((group) => group.tokens.length > 0);
  }, [colors, normalizedQuery]);

  return (
    <>
      <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Theme tokens</p>
          <p className="mt-1 text-xs text-muted-foreground">Select a token to tune its color and opacity.</p>
        </div>
        <ArrowDown className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden="true" />
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="token-search" className="text-sm font-medium">
            Find a token
          </label>
          <Input
            id="token-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or purpose..."
            aria-describedby="token-search-help"
          />
          <p id="token-search-help" className="text-xs text-muted-foreground">
            Search semantic colors such as primary, background, or chart.
          </p>
        </div>

        {groupedTokens.length > 0 ? (
          groupedTokens.map((group) => (
            <section key={group.id} aria-labelledby={`token-group-${group.id}`}>
              <div className="mb-2">
                <h2 id={`token-group-${group.id}`} className="text-sm font-semibold">
                  {group.label}
                </h2>
                <p className="text-xs text-muted-foreground">{group.description}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {group.tokens.map((definition) => {
                  const config = colors[definition.key];
                  return (
                    <ColorTokenCard
                      key={definition.key}
                      name={definition.key}
                      hue={config.hue}
                      saturation={config.saturation}
                      lightness={config.lightness}
                      alpha={config.alpha ?? 1}
                      colorFormat={colorFormat}
                      includeAlpha={includeAlpha}
                      onSelect={onSelectToken}
                    />
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No tokens match “{query}”.
          </p>
        )}
      </div>
    </>
  );
});
