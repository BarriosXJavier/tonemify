"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Copy, Trash, Palette, Sparkles, Package } from "lucide-react";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ColorConfig } from "@/lib/types";
import { serializeThemeToCSS } from "@/lib/theme-serialization";
import { StoredThemeRecord, themeStorage } from "@/lib/theme-storage";

function toHslCssString(color: ColorConfig | undefined, fallback: string): string {
  if (!color) return fallback;
  const alpha = color.alpha ?? 1;
  return alpha < 1
    ? `hsla(${color.hue}, ${color.saturation}%, ${color.lightness}%, ${alpha})`
    : `hsl(${color.hue}, ${color.saturation}%, ${color.lightness}%)`;
}

const SavedThemesPage = () => {
  const router = useRouter();
  const [savedThemes, setSavedThemes] = useState<StoredThemeRecord[]>([]);

  useEffect(() => {
    const syncThemes = () => {
      const { themes, errors } = themeStorage.list();
      setSavedThemes(themes);
      if (errors.length > 0) {
        console.warn("Skipped corrupted saved themes:", errors);
      }
    };

    syncThemes();
    return themeStorage.watch(() => {
      syncThemes();
    });
  }, []);

  const deleteTheme = (key: string, themeName: string) => {
    const result = themeStorage.remove(key);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSavedThemes((prev) => prev.filter((item) => item.key !== key));
    toast.success(`Theme "${themeName}" deleted!`);
  };

  const copyTheme = async (record: StoredThemeRecord) => {
    try {
      const css = serializeThemeToCSS(record.theme);
      await navigator.clipboard.writeText(css);
      toast.success(`"${record.theme.name}" CSS copied to clipboard!`);
    } catch {
      toast.error("Failed to copy theme CSS to clipboard.");
    }
  };

  const applyTheme = (record: StoredThemeRecord) => {
    const result = themeStorage.setPendingTheme(record.theme);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Redirecting to apply "${record.theme.name}"...`);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-8 sm:py-12 mt-16 sm:mt-20">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 sm:mb-12">
          <div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-primary">
              Saved Themes
            </h1>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
              {savedThemes.length} theme
              {savedThemes.length !== 1 ? "s" : ""} in your
              collection
            </p>
          </div>
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Create New Theme
            </Link>
          </Button>
        </div>

        {savedThemes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {savedThemes.map((record) => {
              const { key, theme } = record;
              const colors = theme.light;

              const mainColors = [
                { name: "Primary", color: toHslCssString(colors.primary, "#8b5cf6") },
                {
                  name: "Secondary",
                  color: toHslCssString(colors.secondary, "#06b6d4"),
                },
                { name: "Accent", color: toHslCssString(colors.accent, "#f59e0b") },
                {
                  name: "Background",
                  color: toHslCssString(colors.background, "#ffffff"),
                },
                {
                  name: "Foreground",
                  color: toHslCssString(colors.foreground, "#000000"),
                },
                {
                  name: "Destructive",
                  color: toHslCssString(colors.destructive, "#ef4444"),
                },
              ];

              const isOKLCH = theme.format === "oklch";

              return (
                <Card
                  key={key}
                  className="group hover:shadow-xl transition-all duration-300 hover:scale-[1.02] flex flex-col overflow-hidden border-2"
                >
                  <CardHeader className="space-y-2 pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="truncate text-lg font-semibold flex items-center gap-2">
                        <Palette className="h-4 w-4 flex-shrink-0 text-primary" />
                        <span className="truncate">{theme.name}</span>
                      </CardTitle>
                      {isOKLCH && (
                        <Badge
                          variant="secondary"
                          className="text-xs flex-shrink-0"
                        >
                          OKLCH
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">
                      Click to preview colors
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-grow space-y-4 pb-4">
                    {/* Main Color Strip */}
                    <div className="relative h-20 w-full rounded-lg overflow-hidden shadow-inner ring-1 ring-black/5">
                      <div className="flex h-full">
                        {mainColors.slice(0, 6).map((item, index) => (
                          <div
                            key={index}
                            className="flex-1 transition-all hover:flex-[1.5] group/color relative"
                            style={{ backgroundColor: item.color }}
                            title={item.name}
                          >
                            <div className="absolute inset-0 bg-black/0 group-hover/color:bg-black/10 transition-colors flex items-center justify-center">
                              <span className="text-xs font-medium text-white opacity-0 group-hover/color:opacity-100 transition-opacity drop-shadow-lg">
                                {item.name}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Color Details Grid */}
                    <div className="grid grid-cols-3 gap-2">
                      {mainColors.slice(0, 3).map((item, index) => (
                        <div
                          key={index}
                          className="flex flex-col items-center gap-1.5"
                        >
                          <div
                            className="w-full h-12 rounded-md shadow-sm border border-black/10"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-xs text-muted-foreground truncate w-full text-center">
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t">
                      <div className="flex items-center gap-1">
                        <Package className="h-3 w-3" />
                        <span>{Object.keys(colors).length} colors</span>
                      </div>
                      <div className="h-3 w-px bg-border" />
                      <span>{isOKLCH ? "Perceptual" : "Standard"}</span>
                    </div>
                  </CardContent>

                  {/* Actions */}
                  <div className="bg-muted/50 p-3 border-t space-y-2">
                    <div className="flex gap-2">
                      <Button
                        onClick={() => applyTheme(record)}
                        className="flex-1 gap-2"
                        size="sm"
                      >
                        <Palette className="h-4 w-4" />
                        Apply Theme
                      </Button>
                      <Button
                        onClick={() => copyTheme(record)}
                        variant="secondary"
                        className="flex-1 gap-2"
                        size="sm"
                      >
                        <Copy className="h-4 w-4" />
                        Copy CSS
                      </Button>
                    </div>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
                        >
                          <Trash className="h-4 w-4" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete &quot;{theme.name}&quot;?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently
                            delete your theme.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteTheme(key, theme.name)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 sm:py-32">
            <div className="max-w-md mx-auto space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center">
                <Palette className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-semibold">
                  No Saved Themes Yet
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Start creating beautiful themes and save them here for quick
                  access
                </p>
              </div>
              <Button asChild size="lg" className="gap-2">
                <Link href="/">
                  <Sparkles className="h-4 w-4" />
                  Create Your First Theme
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedThemesPage;

