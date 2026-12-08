import { Suspense } from "react";
import SharedThemeClient from "./shared-theme-client";

export default function SharedThemePage() {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <SharedThemeClient />
    </Suspense>
  );
}
