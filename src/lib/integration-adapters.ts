import { Theme } from "./theme-model";

/** Provider-neutral contracts for optional repository, gallery, and plugin integrations. */
export interface ThemeRepositoryAdapter {
  readonly id: string;
  read(path: string): Promise<string>;
  write(path: string, contents: string, message?: string): Promise<void>;
}

export interface ThemeGalleryAdapter {
  readonly id: string;
  publish(theme: Theme): Promise<{ url: string }>;
  revoke(id: string): Promise<void>;
}

export interface ThemePlugin {
  readonly id: string;
  readonly name: string;
  serialize?(theme: Theme): string;
  parse?(input: string): Theme | null;
}

const plugins = new Map<string, ThemePlugin>();

export function registerThemePlugin(plugin: ThemePlugin): () => void {
  if (!plugin.id.trim() || !plugin.name.trim()) {
    throw new Error("Theme plugins require a non-empty id and name.");
  }
  plugins.set(plugin.id, plugin);
  return () => plugins.delete(plugin.id);
}

export function listThemePlugins(): ThemePlugin[] {
  return [...plugins.values()];
}
