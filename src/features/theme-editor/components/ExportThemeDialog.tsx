"use client";

import { useMemo, useState } from "react";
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
import {
  serializeThemeToCSS,
  serializeThemeToJSON,
  serializeThemeToTailwindV3,
  serializeThemeToTailwindV4,
} from "@/lib/theme-serialization";

type ExportFormat = "css" | "json" | "tailwind-v3" | "tailwind-v4";

interface ExportThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: Theme;
}

const formatLabels: Record<ExportFormat, string> = {
  css: "shadcn CSS variables",
  json: "Theme JSON",
  "tailwind-v3": "Tailwind v3 config",
  "tailwind-v4": "Tailwind v4 @theme CSS",
};

export function ExportThemeDialog({
  open,
  onOpenChange,
  theme,
}: ExportThemeDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("css");

  const output = useMemo(() => {
    switch (format) {
      case "json":
        return serializeThemeToJSON(theme);
      case "tailwind-v3":
        return serializeThemeToTailwindV3(theme);
      case "tailwind-v4":
        return serializeThemeToTailwindV4(theme);
      case "css":
      default:
        return serializeThemeToCSS(theme);
    }
  }, [format, theme]);

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(output);
      toast.success(`${formatLabels[format]} copied to clipboard.`);
    } catch {
      toast.error("Failed to copy export.");
    }
  };

  const downloadOutput = () => {
    const extension = format === "json" ? "json" : format === "tailwind-v3" ? "js" : "css";
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${theme.id || "tonemify-theme"}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Export theme</DialogTitle>
          <DialogDescription>
            Export the current theme in a format ready for your project.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <label htmlFor="export-format" className="text-sm font-medium">
            Export format
          </label>
          <select
            id="export-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as ExportFormat)}
            className="w-full rounded-md border border-input bg-background p-2 text-sm"
          >
            {Object.entries(formatLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <textarea
            readOnly
            value={output}
            aria-label={`${formatLabels[format]} output`}
            className="min-h-[320px] w-full rounded-md border bg-muted/30 p-3 font-mono text-xs"
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button variant="outline" onClick={downloadOutput}>
              Download
            </Button>
            <Button onClick={copyOutput}>Copy export</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
