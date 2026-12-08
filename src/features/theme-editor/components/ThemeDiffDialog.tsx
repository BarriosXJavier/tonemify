"use client";

import { useMemo } from "react";
import { Copy, GitCompare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Theme } from "@/lib/theme-model";
import { diffThemes, formatThemeDiff } from "@/lib/theme-diff";
import { serializeThemeToCSS } from "@/lib/theme-serialization";

interface ThemeDiffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  before: Theme;
  after: Theme;
}

export function ThemeDiffDialog({
  open,
  onOpenChange,
  before,
  after,
}: ThemeDiffDialogProps) {
  const changes = useMemo(() => diffThemes(before, after), [before, after]);
  const diffText = useMemo(() => formatThemeDiff(changes), [changes]);
  const patchText = useMemo(
    () => `/* Tonemify theme patch */\n${serializeThemeToCSS(after)}`,
    [after],
  );

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard.`);
    } catch {
      toast.error(`Failed to copy ${label.toLowerCase()}.`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitCompare className="h-5 w-5" />
            Compare themes
          </DialogTitle>
          <DialogDescription>
            Comparing the initial theme with the current editor state.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border bg-muted/30 p-3 text-sm">
            <span>{changes.length} changed value{changes.length === 1 ? "" : "s"}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => copy(diffText, "Theme diff")}
              disabled={changes.length === 0}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy diff
            </Button>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-muted/20 p-3 text-xs">
            {diffText}
          </pre>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Generated CSS patch</h3>
              <Button size="sm" variant="outline" onClick={() => copy(patchText, "CSS patch")}>
                <Copy className="mr-2 h-4 w-4" /> Copy patch
              </Button>
            </div>
            <pre className="max-h-64 overflow-auto rounded-md border bg-muted/20 p-3 text-xs">
              {patchText}
            </pre>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
