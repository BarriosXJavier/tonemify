"use client";

import React, { memo, useCallback } from "react";
import { ColorControls } from "@/components/color-controls";
import { hexToHSL } from "@/lib/color-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ColorConfig } from "@/lib/types";

interface ColorTokenEditorDialogProps {
  activeToken: string | null;
  color: ColorConfig | null;
  onClose: () => void;
  onChangeColor: (
    token: string,
    property: keyof ColorConfig,
    value: number,
  ) => void;
  onCommitColor: () => void;
}

export const ColorTokenEditorDialog = memo(function ColorTokenEditorDialog({
  activeToken,
  color,
  onClose,
  onChangeColor,
  onCommitColor,
}: ColorTokenEditorDialogProps) {
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose],
  );

  const handleFieldChange = useCallback(
    (property: keyof ColorConfig, value: number) => {
      if (!activeToken) return;
      onChangeColor(activeToken, property, value);
    },
    [activeToken, onChangeColor],
  );

  const handleHexChange = useCallback(
    (hex: string) => {
      if (!activeToken) return;

      const nextColor = hexToHSL(hex);
      if (!nextColor) return;

      onChangeColor(activeToken, "hue", nextColor.hue);
      onChangeColor(activeToken, "saturation", nextColor.saturation);
      onChangeColor(activeToken, "lightness", nextColor.lightness);
      onChangeColor(activeToken, "alpha", nextColor.alpha ?? 1);
      onCommitColor();
    },
    [activeToken, onChangeColor, onCommitColor],
  );

  return (
    <Dialog open={activeToken !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] overflow-y-auto p-3 sm:w-full sm:max-w-lg sm:p-6">
        <DialogHeader>
          <DialogTitle className="capitalize">{activeToken ?? ""}</DialogTitle>
        </DialogHeader>
        {activeToken && color && (
          <ColorControls
            color={{
              ...color,
              alpha: color.alpha ?? 1,
            }}
            onChange={handleFieldChange}
            onCommit={onCommitColor}
            onHexChange={handleHexChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
});
