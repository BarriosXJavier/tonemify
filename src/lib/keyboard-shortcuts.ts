/**
 * Keyboard shortcut configuration
 */
export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  description: string;
  action: () => void;
}

export type EditorShortcutId =
  | "copy"
  | "save"
  | "random"
  | "light"
  | "dark"
  | "undo"
  | "redo";

export interface EditorShortcutDefinition {
  id: EditorShortcutId;
  key: string;
  usesPrimaryModifier: boolean;
  shiftKey?: boolean;
  description: string;
}

export const EDITOR_SHORTCUT_DEFINITIONS: readonly EditorShortcutDefinition[] = [
  {
    id: "copy",
    key: "c",
    usesPrimaryModifier: true,
    description: "Copy theme CSS",
  },
  {
    id: "save",
    key: "s",
    usesPrimaryModifier: true,
    description: "Save theme",
  },
  {
    id: "random",
    key: "r",
    usesPrimaryModifier: true,
    description: "Generate random theme",
  },
  {
    id: "light",
    key: "l",
    usesPrimaryModifier: true,
    description: "Switch to light mode",
  },
  {
    id: "dark",
    key: "d",
    usesPrimaryModifier: true,
    description: "Switch to dark mode",
  },
  {
    id: "undo",
    key: "z",
    usesPrimaryModifier: true,
    description: "Undo theme change",
  },
  {
    id: "redo",
    key: "z",
    usesPrimaryModifier: true,
    shiftKey: true,
    description: "Redo theme change",
  },
] as const;

const noop = () => {};

/**
 * Build concrete KeyboardShortcut objects from the shared shortcut definitions.
 */
export function buildEditorShortcuts(
  handlers: Partial<Record<EditorShortcutId, () => void>> = {},
  modifierKey: "ctrlKey" | "metaKey" = getModifierKey(),
): KeyboardShortcut[] {
  return EDITOR_SHORTCUT_DEFINITIONS.map((def) => ({
    key: def.key,
    ...(def.usesPrimaryModifier ? { [modifierKey]: true } : {}),
    ...(def.shiftKey ? { shiftKey: true } : {}),
    description: def.description,
    action: handlers[def.id] ?? noop,
  }));
}

/**
 * Check if keyboard event matches shortcut
 */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: KeyboardShortcut,
): boolean {
  const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
  const ctrlMatches = !!event.ctrlKey === !!shortcut.ctrlKey;
  const shiftMatches = !!event.shiftKey === !!shortcut.shiftKey;
  const altMatches = !!event.altKey === !!shortcut.altKey;
  const metaMatches = !!event.metaKey === !!shortcut.metaKey;

  return keyMatches && ctrlMatches && shiftMatches && altMatches && metaMatches;
}

/**
 * Format shortcut for display
 */
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];

  // Use Cmd on Mac, Ctrl on others
  const isMac =
    typeof window !== "undefined" &&
    navigator.platform.toUpperCase().indexOf("MAC") >= 0;

  if (shortcut.ctrlKey || shortcut.metaKey) {
    parts.push(isMac ? "⌘" : "Ctrl");
  }
  if (shortcut.shiftKey) {
    parts.push("Shift");
  }
  if (shortcut.altKey) {
    parts.push(isMac ? "⌥" : "Alt");
  }

  parts.push(shortcut.key.toUpperCase());

  return parts.join(" + ");
}

/**
 * Get modifier key based on platform
 */
export function getModifierKey(): "ctrlKey" | "metaKey" {
  const isMac =
    typeof window !== "undefined" &&
    navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  return isMac ? "metaKey" : "ctrlKey";
}
