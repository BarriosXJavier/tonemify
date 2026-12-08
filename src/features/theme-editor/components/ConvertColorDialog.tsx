"use client";

import React, { memo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { convertColor, parseToHSL } from "@/lib/color-utils";

interface ConvertColorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type InputColorFormat = "hex" | "rgb" | "hsl" | "oklch";
type OutputColorFormat = "hex" | "rgb" | "rgba" | "hsl" | "hsla" | "custom";

export const ConvertColorDialog = memo(function ConvertColorDialog({
  open,
  onOpenChange,
}: ConvertColorDialogProps) {
  const [colorInput, setColorInput] = useState("");
  const [inputFormat, setInputFormat] = useState<InputColorFormat>("hex");
  const [selectedFormat, setSelectedFormat] = useState<OutputColorFormat>("hex");
  const [convertedColor, setConvertedColor] = useState<string | null>(null);

  const handleConvert = () => {
    const trimmedInput = colorInput.trim();
    const parsed = parseToHSL(trimmedInput, inputFormat);
    if (!parsed) {
      toast.error(
        `Invalid ${inputFormat.toUpperCase()} color format. Please check your input.`,
      );
      setConvertedColor(null);
      return;
    }

    const hslString = `hsl(${parsed.hue}, ${parsed.saturation}%, ${parsed.lightness}%)`;
    const result = convertColor(hslString, selectedFormat);
    if (result) {
      setConvertedColor(result);
      toast.success("Color converted successfully!");
    } else {
      toast.error("Conversion failed. Please try again.");
      setConvertedColor(null);
    }
  };

  const handleCopy = async () => {
    if (!convertedColor) {
      toast.error("No converted color to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(convertedColor);
      toast.success("Converted color copied to clipboard!");
    } catch {
      toast.error("Failed to copy converted color.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convert Color</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Input Format</label>
            <select
              value={inputFormat}
              onChange={(e) =>
                setInputFormat(e.target.value as InputColorFormat)
              }
              className="w-full p-2 border rounded bg-background"
            >
              <option value="hex">HEX (e.g., #F54927 or F54927)</option>
              <option value="rgb">RGB (e.g., 245, 73, 39)</option>
              <option value="hsl">HSL (e.g., 10, 91, 56)</option>
              <option value="oklch">OKLCH (e.g., 0.65, 0.21, 33)</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Color Value</label>
            <Input
              type="text"
              value={colorInput}
              onChange={(e) => setColorInput(e.target.value)}
              placeholder={
                inputFormat === "hex"
                  ? "#F54927"
                  : inputFormat === "rgb"
                    ? "245, 73, 39"
                    : inputFormat === "hsl"
                      ? "10, 91, 56"
                      : "0.65, 0.21, 33"
              }
              className="w-full p-2 border rounded"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Convert To</label>
            <select
              value={selectedFormat}
              onChange={(e) =>
                setSelectedFormat(e.target.value as OutputColorFormat)
              }
              className="w-full p-2 border rounded bg-background"
            >
              <option value="hex">HEX</option>
              <option value="rgb">RGB</option>
              <option value="rgba">RGBA</option>
              <option value="hsl">HSL</option>
              <option value="hsla">HSLA</option>
              <option value="custom">Custom (--primary: h s% l%;)</option>
            </select>
          </div>
          {convertedColor && (
            <div className="p-3 border rounded bg-muted">
              <div className="text-sm font-medium mb-1">Result:</div>
              <div className="font-mono text-sm break-all">{convertedColor}</div>
            </div>
          )}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleConvert}>
              Convert
            </Button>
            <Button
              variant="outline"
              onClick={handleCopy}
              disabled={!convertedColor}
            >
              Copy
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});
