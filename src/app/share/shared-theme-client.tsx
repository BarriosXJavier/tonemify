"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, ExternalLink, Palette } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { decodeThemeModelFromURL, encodeThemeModelToURL } from "@/lib/url-sharing";
import { serializeThemeToCSS } from "@/lib/theme-serialization";

export default function SharedThemeClient() {
  const params = useSearchParams();
  const router = useRouter();
  const encoded = params.get("theme") ?? "";
  const decoded = useMemo(() => decodeThemeModelFromURL(encoded), [encoded]);

  const duplicate = () => {
    if (decoded) router.push(`/?theme=${encodeURIComponent(encodeThemeModelToURL(decoded.theme))}`);
  };

  const copyCSS = async () => {
    if (!decoded) return;
    try {
      await navigator.clipboard.writeText(serializeThemeToCSS(decoded.theme));
      toast.success("Theme CSS copied.");
    } catch {
      toast.error("Failed to copy theme CSS.");
    }
  };

  if (!decoded) {
    return (
      <main className="container mx-auto flex min-h-screen items-center justify-center px-4 py-16">
        <Card className="w-full max-w-lg text-center">
          <CardHeader><CardTitle>Shared theme unavailable</CardTitle><CardDescription>This link is missing a valid versioned theme payload.</CardDescription></CardHeader>
          <CardContent><Button onClick={() => router.push("/")}>Open Tonemify</Button></CardContent>
        </Card>
      </main>
    );
  }

  const { theme } = decoded;
  const colors = Object.entries(theme.light).slice(0, 12);
  return (
    <main className="container mx-auto min-h-screen max-w-5xl px-4 py-16 sm:py-24">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div><div className="mb-2 flex items-center gap-2 text-primary"><Palette className="h-5 w-5" /><span className="text-sm">Shared theme</span></div><CardTitle className="text-3xl">{theme.name}</CardTitle><CardDescription className="mt-2">Read-only preview · version {theme.schemaVersion} · {theme.format.toUpperCase()}</CardDescription></div>
          <Badge variant="secondary">Radius {theme.radius}</Badge>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {colors.map(([name, color]) => <div key={name} className="rounded-lg border p-2"><div className="h-16 rounded-md" style={{ backgroundColor: `hsl(${color.hue}, ${color.saturation}%, ${color.lightness}%)` }} /><p className="mt-2 truncate text-xs font-medium">{name}</p></div>)}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row"><Button onClick={duplicate}><ExternalLink className="mr-2 h-4 w-4" />Duplicate and edit</Button><Button variant="outline" onClick={copyCSS}><Copy className="mr-2 h-4 w-4" />Copy CSS</Button></div>
        </CardContent>
      </Card>
    </main>
  );
}
