"use client";

import React, { memo } from "react";
import { Button } from "@/components/ui/button";
import { ThemeHistoryEntry } from "@/features/theme-editor/state/theme-reducer";

interface RecentHistoryStripProps {
  history: ThemeHistoryEntry[];
  historyIndex: number;
  activeMode: "light" | "dark";
  onJumpToHistory: (index: number) => void;
  onClearHistory: () => void;
}

export const RecentHistoryStrip = memo(function RecentHistoryStrip({
  history,
  historyIndex,
  activeMode,
  onJumpToHistory,
  onClearHistory,
}: RecentHistoryStripProps) {
  if (history.length <= 1) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">
          Recent Themes ({history.length})
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearHistory}
          className="text-xs h-7"
        >
          Clear History
        </Button>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3 scroll-smooth snap-x">
        {history.map((entry, index) => {
          const isActive = index === historyIndex;
          const colors = activeMode === "light" ? entry.light : entry.dark;

          return (
            <button
              key={index}
              onClick={() => onJumpToHistory(index)}
              aria-current={isActive ? "true" : undefined}
              className={`
                flex-shrink-0
                w-52 sm:w-60
                overflow-hidden
                rounded-xl
                border
                bg-card
                text-left
                snap-start
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:shadow-md
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-ring
                ${
                  isActive
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border hover:border-primary/50"
                }
              `}
              title={`Theme ${index + 1}${isActive ? " (Active)" : ""}`}
            >
              <div className="h-28 p-2" style={{ backgroundColor: colorValue(colors.background) }}>
                <div className="flex h-full overflow-hidden rounded-md border border-black/10 shadow-sm" style={{ backgroundColor: colorValue(colors.card) }}>
                  <div className="w-7 shrink-0 p-1.5" style={{ backgroundColor: colorValue(colors.primary) }}>
                    <div className="h-1.5 w-full rounded-full bg-white/70" />
                    <div className="mt-2 space-y-1">
                      <div className="h-1 w-3/4 rounded-full bg-white/50" />
                      <div className="h-1 w-full rounded-full bg-white/40" />
                      <div className="h-1 w-2/3 rounded-full bg-white/40" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 p-2" style={{ color: colorValue(colors.foreground) }}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-1.5 w-1/3 rounded-full" style={{ backgroundColor: colorValue(colors.foreground) }} />
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: colorValue(colors.accent) }} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-1.5">
                      <div className="h-9 rounded-sm" style={{ backgroundColor: colorValue(colors.muted) }} />
                      <div className="h-9 rounded-sm" style={{ backgroundColor: colorValue(colors.secondary) }} />
                    </div>
                    <div className="mt-2 h-1.5 w-2/3 rounded-full" style={{ backgroundColor: colorValue(colors.foreground), opacity: 0.35 }} />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
                <span className="text-xs font-medium text-foreground">Theme {index + 1}</span>
                <span className="text-[11px] text-muted-foreground">{isActive ? "Current" : "Open"}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});

function colorValue(color: { hue?: number; saturation?: number; lightness?: number; alpha?: number } | undefined) {
  if (!color) return "transparent";
  return `hsl(${color.hue ?? 0} ${color.saturation ?? 0}% ${color.lightness ?? 0}%${color.alpha !== undefined && color.alpha < 1 ? ` / ${color.alpha}` : ""})`;
}
