"use client";

import React, { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface SaveThemeDialogProps {
  open: boolean;
  includeAlpha: boolean;
  onOpenChange: (open: boolean) => void;
  onIncludeAlphaChange: (includeAlpha: boolean) => void;
  onSave: (name: string) => boolean;
}

export const SaveThemeDialog = memo(function SaveThemeDialog({
  open,
  includeAlpha,
  onOpenChange,
  onIncludeAlphaChange,
  onSave,
}: SaveThemeDialogProps) {
  const [themeInput, setThemeInput] = useState("");

  const handleSave = () => {
    const saved = onSave(themeInput);
    if (saved) {
      setThemeInput("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save Theme</DialogTitle>
        </DialogHeader>
        <Input
          value={themeInput}
          onChange={(e) => setThemeInput(e.target.value)}
          placeholder="Enter theme name"
          className="mb-4 h-11"
        />
        <div className="flex items-center mb-4">
          <Checkbox
            checked={includeAlpha}
            onCheckedChange={(checked) =>
              onIncludeAlphaChange(checked === true)
            }
            id="includeAlpha"
          />
          <label htmlFor="includeAlpha" className="ml-2">
            Include alpha channel
          </label>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={handleSave}>
            Save
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
