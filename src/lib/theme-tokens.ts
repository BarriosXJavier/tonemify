export type SemanticTokenGroup =
  | "surfaces"
  | "actions"
  | "status"
  | "borders"
  | "charts"
  | "sidebar";

export type EditableColorField = "hue" | "saturation" | "lightness" | "alpha";

export type ThemeTokenKey =
  | "background"
  | "foreground"
  | "card"
  | "card-foreground"
  | "popover"
  | "popover-foreground"
  | "primary"
  | "primary-foreground"
  | "secondary"
  | "secondary-foreground"
  | "muted"
  | "muted-foreground"
  | "accent"
  | "accent-foreground"
  | "destructive"
  | "destructive-foreground"
  | "success"
  | "success-foreground"
  | "warning"
  | "warning-foreground"
  | "info"
  | "info-foreground"
  | "border"
  | "input"
  | "ring"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5"
  | "sidebar"
  | "sidebar-foreground"
  | "sidebar-primary"
  | "sidebar-primary-foreground"
  | "sidebar-accent"
  | "sidebar-accent-foreground"
  | "sidebar-border"
  | "sidebar-ring";

export interface TokenGroupDefinition {
  id: SemanticTokenGroup;
  label: string;
  description: string;
}

export interface TokenMetadata {
  key: ThemeTokenKey;
  cssVar: `--${ThemeTokenKey}`;
  label: string;
  group: SemanticTokenGroup;
  description: string;
  role: "background" | "foreground" | "border" | "chart";
  foregroundPair?: ThemeTokenKey;
  backgroundPair?: ThemeTokenKey;
  required: boolean;
  supportsAlpha: boolean;
  editableFields: readonly EditableColorField[];
}

export const RADIUS_PRESETS = ["0", "0.3rem", "0.5rem", "0.75rem", "1rem"] as const;
export const DEFAULT_RADIUS = "0.5rem";

const ALL_COLOR_FIELDS: readonly EditableColorField[] = [
  "hue",
  "saturation",
  "lightness",
  "alpha",
];

export const TOKEN_GROUP_DEFINITIONS: readonly TokenGroupDefinition[] = [
  {
    id: "surfaces",
    label: "Surfaces & Text",
    description: "Page background, cards, popovers, and primary text colors.",
  },
  {
    id: "actions",
    label: "Actions & Interactive",
    description: "Primary, secondary, muted, and accent interactive surfaces.",
  },
  {
    id: "status",
    label: "Semantic Status",
    description: "Destructive, success, warning, and informational states.",
  },
  {
    id: "borders",
    label: "Borders & Focus",
    description: "Control borders, input outlines, and focus ring indicators.",
  },
  {
    id: "charts",
    label: "Data Visualization",
    description: "Categorical chart series palette tokens.",
  },
  {
    id: "sidebar",
    label: "Sidebar",
    description: "Dedicated navigation sidebar surfaces, borders, and active states.",
  },
] as const;

export const THEME_TOKEN_DEFINITIONS: readonly TokenMetadata[] = [
  // Surfaces & Text
  {
    key: "background",
    cssVar: "--background",
    label: "Background",
    group: "surfaces",
    description: "Default page canvas background.",
    role: "background",
    foregroundPair: "foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "foreground",
    cssVar: "--foreground",
    label: "Foreground",
    group: "surfaces",
    description: "Default body text color on background.",
    role: "foreground",
    backgroundPair: "background",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "card",
    cssVar: "--card",
    label: "Card",
    group: "surfaces",
    description: "Elevated card container surface.",
    role: "background",
    foregroundPair: "card-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "card-foreground",
    cssVar: "--card-foreground",
    label: "Card Foreground",
    group: "surfaces",
    description: "Text color rendered inside cards.",
    role: "foreground",
    backgroundPair: "card",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "popover",
    cssVar: "--popover",
    label: "Popover",
    group: "surfaces",
    description: "Floating menu, tooltip, and popover surface.",
    role: "background",
    foregroundPair: "popover-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "popover-foreground",
    cssVar: "--popover-foreground",
    label: "Popover Foreground",
    group: "surfaces",
    description: "Text color rendered inside popovers and menus.",
    role: "foreground",
    backgroundPair: "popover",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },

  // Actions & Interactive
  {
    key: "primary",
    cssVar: "--primary",
    label: "Primary",
    group: "actions",
    description: "Main brand and primary action fill.",
    role: "background",
    foregroundPair: "primary-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "primary-foreground",
    cssVar: "--primary-foreground",
    label: "Primary Foreground",
    group: "actions",
    description: "Text and icon color on primary surfaces.",
    role: "foreground",
    backgroundPair: "primary",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "secondary",
    cssVar: "--secondary",
    label: "Secondary",
    group: "actions",
    description: "Subtle secondary button and badge fill.",
    role: "background",
    foregroundPair: "secondary-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "secondary-foreground",
    cssVar: "--secondary-foreground",
    label: "Secondary Foreground",
    group: "actions",
    description: "Text color on secondary surfaces.",
    role: "foreground",
    backgroundPair: "secondary",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "muted",
    cssVar: "--muted",
    label: "Muted",
    group: "actions",
    description: "Low-emphasis container and skeleton surface.",
    role: "background",
    foregroundPair: "muted-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "muted-foreground",
    cssVar: "--muted-foreground",
    label: "Muted Foreground",
    group: "actions",
    description: "Secondary helper text and captions.",
    role: "foreground",
    backgroundPair: "muted",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "accent",
    cssVar: "--accent",
    label: "Accent",
    group: "actions",
    description: "Hover highlight and accented surface.",
    role: "background",
    foregroundPair: "accent-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "accent-foreground",
    cssVar: "--accent-foreground",
    label: "Accent Foreground",
    group: "actions",
    description: "Text color on accent surfaces.",
    role: "foreground",
    backgroundPair: "accent",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },

  // Status
  {
    key: "destructive",
    cssVar: "--destructive",
    label: "Destructive",
    group: "status",
    description: "Error and destructive action surface.",
    role: "background",
    foregroundPair: "destructive-foreground",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "destructive-foreground",
    cssVar: "--destructive-foreground",
    label: "Destructive Foreground",
    group: "status",
    description: "Text color on destructive surfaces.",
    role: "foreground",
    backgroundPair: "destructive",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "success",
    cssVar: "--success",
    label: "Success",
    group: "status",
    description: "Positive confirmation and success surface.",
    role: "background",
    foregroundPair: "success-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "success-foreground",
    cssVar: "--success-foreground",
    label: "Success Foreground",
    group: "status",
    description: "Text color on success surfaces.",
    role: "foreground",
    backgroundPair: "success",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "warning",
    cssVar: "--warning",
    label: "Warning",
    group: "status",
    description: "Caution and warning notice surface.",
    role: "background",
    foregroundPair: "warning-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "warning-foreground",
    cssVar: "--warning-foreground",
    label: "Warning Foreground",
    group: "status",
    description: "Text color on warning surfaces.",
    role: "foreground",
    backgroundPair: "warning",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "info",
    cssVar: "--info",
    label: "Info",
    group: "status",
    description: "Informational badge and callout surface.",
    role: "background",
    foregroundPair: "info-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "info-foreground",
    cssVar: "--info-foreground",
    label: "Info Foreground",
    group: "status",
    description: "Text color on informational surfaces.",
    role: "foreground",
    backgroundPair: "info",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },

  // Borders & Focus
  {
    key: "border",
    cssVar: "--border",
    label: "Border",
    group: "borders",
    description: "Default hairline border color.",
    role: "border",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "input",
    cssVar: "--input",
    label: "Input",
    group: "borders",
    description: "Form field border and outline color.",
    role: "border",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "ring",
    cssVar: "--ring",
    label: "Focus Ring",
    group: "borders",
    description: "Keyboard focus outline ring color.",
    role: "border",
    required: true,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },

  // Charts
  {
    key: "chart-1",
    cssVar: "--chart-1",
    label: "Chart 1",
    group: "charts",
    description: "Primary chart series color.",
    role: "chart",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "chart-2",
    cssVar: "--chart-2",
    label: "Chart 2",
    group: "charts",
    description: "Second chart series color.",
    role: "chart",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "chart-3",
    cssVar: "--chart-3",
    label: "Chart 3",
    group: "charts",
    description: "Third chart series color.",
    role: "chart",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "chart-4",
    cssVar: "--chart-4",
    label: "Chart 4",
    group: "charts",
    description: "Fourth chart series color.",
    role: "chart",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "chart-5",
    cssVar: "--chart-5",
    label: "Chart 5",
    group: "charts",
    description: "Fifth chart series color.",
    role: "chart",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },

  // Sidebar
  {
    key: "sidebar",
    cssVar: "--sidebar",
    label: "Sidebar",
    group: "sidebar",
    description: "Sidebar container background.",
    role: "background",
    foregroundPair: "sidebar-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-foreground",
    cssVar: "--sidebar-foreground",
    label: "Sidebar Foreground",
    group: "sidebar",
    description: "Default text color in the sidebar.",
    role: "foreground",
    backgroundPair: "sidebar",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-primary",
    cssVar: "--sidebar-primary",
    label: "Sidebar Primary",
    group: "sidebar",
    description: "Active navigation item surface in sidebar.",
    role: "background",
    foregroundPair: "sidebar-primary-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-primary-foreground",
    cssVar: "--sidebar-primary-foreground",
    label: "Sidebar Primary Foreground",
    group: "sidebar",
    description: "Text color on active sidebar items.",
    role: "foreground",
    backgroundPair: "sidebar-primary",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-accent",
    cssVar: "--sidebar-accent",
    label: "Sidebar Accent",
    group: "sidebar",
    description: "Hovered navigation item background in sidebar.",
    role: "background",
    foregroundPair: "sidebar-accent-foreground",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-accent-foreground",
    cssVar: "--sidebar-accent-foreground",
    label: "Sidebar Accent Foreground",
    group: "sidebar",
    description: "Text color on hovered sidebar items.",
    role: "foreground",
    backgroundPair: "sidebar-accent",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-border",
    cssVar: "--sidebar-border",
    label: "Sidebar Border",
    group: "sidebar",
    description: "Divider and edge border color in sidebar.",
    role: "border",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
  {
    key: "sidebar-ring",
    cssVar: "--sidebar-ring",
    label: "Sidebar Ring",
    group: "sidebar",
    description: "Focus ring color inside sidebar.",
    role: "border",
    required: false,
    supportsAlpha: true,
    editableFields: ALL_COLOR_FIELDS,
  },
] as const;

export const THEME_TOKEN_MAP: ReadonlyMap<string, TokenMetadata> = new Map(
  THEME_TOKEN_DEFINITIONS.map((token) => [token.key, token]),
);

export const THEME_TOKEN_KEYS: readonly ThemeTokenKey[] =
  THEME_TOKEN_DEFINITIONS.map((token) => token.key);

export const REQUIRED_THEME_TOKEN_KEYS: readonly ThemeTokenKey[] =
  THEME_TOKEN_DEFINITIONS.filter((token) => token.required).map(
    (token) => token.key,
  );

export function isKnownThemeToken(key: string): key is ThemeTokenKey {
  return THEME_TOKEN_MAP.has(key);
}

export function getTokenMetadata(key: string): TokenMetadata | undefined {
  return THEME_TOKEN_MAP.get(key);
}

export function getTokensByGroup(group: SemanticTokenGroup): TokenMetadata[] {
  return THEME_TOKEN_DEFINITIONS.filter((token) => token.group === group);
}
