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
      <div className="flex gap-2 overflow-x-auto pb-2 scroll-smooth">
        {history.map((entry, index) => {
          const isActive = index === historyIndex;
          const colors = activeMode === "light" ? entry.light : entry.dark;

          return (
            <button
              key={index}
              onClick={() => onJumpToHistory(index)}
              className={`
                flex-shrink-0
                rounded-lg
                border-2
                transition-all
                duration-200
                hover:scale-105
                ${
                  isActive
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border hover:border-primary/50"
                }
              `}
              title={`Theme ${index + 1}${isActive ? " (Active)" : ""}`}
            >
              <div className="w-32 h-20 rounded-md overflow-hidden p-2 flex flex-col gap-1">
                <div className="flex gap-1 h-1/3">
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.background?.hue ?? 0}, ${colors.background?.saturation ?? 0}%, ${colors.background?.lightness ?? 0}%)`,
                    }}
                  />
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.foreground?.hue ?? 0}, ${colors.foreground?.saturation ?? 0}%, ${colors.foreground?.lightness ?? 0}%)`,
                    }}
                  />
                </div>
                <div className="flex gap-1 h-1/3">
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.primary?.hue ?? 0}, ${colors.primary?.saturation ?? 0}%, ${colors.primary?.lightness ?? 0}%)`,
                    }}
                  />
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.secondary?.hue ?? 0}, ${colors.secondary?.saturation ?? 0}%, ${colors.secondary?.lightness ?? 0}%)`,
                    }}
                  />
                </div>
                <div className="flex gap-1 h-1/3">
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.accent?.hue ?? 0}, ${colors.accent?.saturation ?? 0}%, ${colors.accent?.lightness ?? 0}%)`,
                    }}
                  />
                  <div
                    className="flex-1 rounded-sm"
                    style={{
                      backgroundColor: `hsl(${colors.muted?.hue ?? 0}, ${colors.muted?.saturation ?? 0}%, ${colors.muted?.lightness ?? 0}%)`,
                    }}
                  />
                </div>
              </div>
              {isActive && (
                <div className="text-[10px] text-center pb-1 font-medium text-primary">
                  Active
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
});
