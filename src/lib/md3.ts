import {
  argbFromHex,
  Blend,
  type DynamicColor,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  SchemeExpressive,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeTonalSpot,
  SchemeVibrant,
  TonalPalette,
} from "@material/material-color-utilities";
import { MaterialShapes, roundedPolygonToPath } from "material-shapes-ts";

export type AccentPreset =
  | "blue"
  | "iris"
  | "teal"
  | "sage"
  | "rose"
  | "amber"
  | "slate";

export type ColorSchemeStyle =
  | "tonalSpot"
  | "expressive"
  | "vibrant"
  | "neutral"
  | "monochrome";
export type ThemeMode = "light" | "dark" | "system";
export type ContrastMode = "standard" | "medium" | "high";

export const ACCENT_PRESETS: {
  id: AccentPreset;
  label: string;
  color: string;
}[] = [
  { id: "blue", label: "Blue", color: "#2574f5" },
  { id: "iris", label: "Iris", color: "#6d56f5" },
  { id: "teal", label: "Teal", color: "#0d9488" },
  { id: "sage", label: "Sage", color: "#2f7d4a" },
  { id: "rose", label: "Rose", color: "#d84365" },
  { id: "amber", label: "Amber", color: "#c97a10" },
  { id: "slate", label: "Slate", color: "#4b5563" },
];

export const COLOR_SCHEMES: { id: ColorSchemeStyle; label: string }[] = [
  { id: "tonalSpot", label: "Tonal" },
  { id: "expressive", label: "Expressive" },
  { id: "vibrant", label: "Vibrant" },
  { id: "neutral", label: "Neutral" },
  { id: "monochrome", label: "Mono" },
];

export const CONTRAST_MODES: {
  id: ContrastMode;
  label: string;
  level: number;
}[] = [
  { id: "standard", label: "Standard", level: 0.0 },
  { id: "medium", label: "Medium", level: 0.5 },
  { id: "high", label: "High", level: 1.0 },
];

export const DEFAULT_SEED = "#2574f5";
export const DEFAULT_SCHEME: ColorSchemeStyle = "tonalSpot";
export const DEFAULT_THEME: ThemeMode = "system";
export const DEFAULT_CONTRAST: ContrastMode = "standard";

export const STORAGE_THEME = "conbord.theme";
export const STORAGE_SEED = "conbord.seed.v2";
export const STORAGE_SCHEME = "conbord.scheme";
export const STORAGE_CONTRAST = "conbord.contrast";
export const STORAGE_SIDEBAR = "conbord.sidebar";
export const STORAGE_CACHED_VARS = "conbord.md3vars.v2";

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
const SUCCESS_BASE = 0xff34c759;
const WARNING_BASE = 0xffff9800;

export function normalizeSeed(value: string | null | undefined): string {
  if (!value) return DEFAULT_SEED;
  if (HEX_COLOR_RE.test(value)) return value.toLowerCase();
  return ACCENT_PRESETS.find((p) => p.id === value)?.color ?? DEFAULT_SEED;
}

export function normalizeScheme(
  value: string | null | undefined,
): ColorSchemeStyle {
  return COLOR_SCHEMES.some((s) => s.id === value)
    ? (value as ColorSchemeStyle)
    : DEFAULT_SCHEME;
}

export function normalizeTheme(value: string | null | undefined): ThemeMode {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : DEFAULT_THEME;
}

export function normalizeContrast(
  value: string | null | undefined,
): ContrastMode {
  return CONTRAST_MODES.some((c) => c.id === value)
    ? (value as ContrastMode)
    : DEFAULT_CONTRAST;
}

export function resolveDark(theme: ThemeMode): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Compute and apply Material Design 3 Expressive (Spec 2025) HCT tokens onto :root.
 * Supports: Tonal Spot, Expressive, Vibrant, Neutral, and Monochrome with 3 contrast levels.
 */
export function applyMd3Theme(
  seedHex: string,
  dark: boolean,
  style: ColorSchemeStyle,
  contrast: ContrastMode = DEFAULT_CONTRAST,
): void {
  if (typeof document === "undefined") return;
  const safeSeed = normalizeSeed(seedHex);
  const sourceArgb = argbFromHex(safeSeed);
  const source = Hct.fromInt(sourceArgb);
  const successPalette = TonalPalette.fromInt(
    Blend.harmonize(SUCCESS_BASE, sourceArgb),
  );
  const warningPalette = TonalPalette.fromInt(
    Blend.harmonize(WARNING_BASE, sourceArgb),
  );
  const contrastLevel =
    CONTRAST_MODES.find((c) => c.id === contrast)?.level ?? 0.0;

  const scheme =
    style === "expressive"
      ? new SchemeExpressive(source, dark, contrastLevel, "2025")
      : style === "vibrant"
        ? new SchemeVibrant(source, dark, contrastLevel, "2025")
        : style === "neutral"
          ? new SchemeNeutral(source, dark, contrastLevel, "2025")
          : style === "monochrome"
            ? new SchemeMonochrome(source, dark, contrastLevel, "2025")
            : new SchemeTonalSpot(source, dark, contrastLevel, "2025");

  const roleHex = (role: DynamicColor): string =>
    hexFromArgb(role.getArgb(scheme));

  const vars: Record<string, string> = {
    "--md-seed": safeSeed,
    "--md-primary": roleHex(MaterialDynamicColors.primary),
    "--md-on-primary": roleHex(MaterialDynamicColors.onPrimary),
    "--md-primary-container": roleHex(MaterialDynamicColors.primaryContainer),
    "--md-on-primary-container": roleHex(
      MaterialDynamicColors.onPrimaryContainer,
    ),
    "--md-secondary": roleHex(MaterialDynamicColors.secondary),
    "--md-on-secondary": roleHex(MaterialDynamicColors.onSecondary),
    "--md-secondary-container": roleHex(
      MaterialDynamicColors.secondaryContainer,
    ),
    "--md-on-secondary-container": roleHex(
      MaterialDynamicColors.onSecondaryContainer,
    ),
    "--md-tertiary": roleHex(MaterialDynamicColors.tertiary),
    "--md-on-tertiary": roleHex(MaterialDynamicColors.onTertiary),
    "--md-tertiary-container": roleHex(MaterialDynamicColors.tertiaryContainer),
    "--md-on-tertiary-container": roleHex(
      MaterialDynamicColors.onTertiaryContainer,
    ),
    "--md-canvas": dark
      ? roleHex(MaterialDynamicColors.surface)
      : roleHex(MaterialDynamicColors.surfaceContainer),
    "--md-sidebar": dark
      ? roleHex(MaterialDynamicColors.surfaceContainerLow)
      : roleHex(MaterialDynamicColors.surfaceContainerHigh),
    "--md-surface": dark
      ? roleHex(MaterialDynamicColors.surfaceContainer)
      : roleHex(MaterialDynamicColors.surfaceContainerLowest),
    "--md-surface-low": dark
      ? roleHex(MaterialDynamicColors.surfaceContainerHigh)
      : roleHex(MaterialDynamicColors.surfaceContainerLow),
    "--md-surface-high": dark
      ? roleHex(MaterialDynamicColors.surfaceContainerHighest)
      : roleHex(MaterialDynamicColors.surfaceContainerHigh),
    "--md-surface-highest": dark
      ? roleHex(MaterialDynamicColors.surfaceBright)
      : roleHex(MaterialDynamicColors.surfaceContainerHighest),
    "--md-on-surface": roleHex(MaterialDynamicColors.onSurface),
    "--md-on-surface-muted": roleHex(MaterialDynamicColors.onSurfaceVariant),
    "--md-on-surface-subtle": roleHex(MaterialDynamicColors.onSurfaceVariant),
    "--md-outline-variant": roleHex(MaterialDynamicColors.outlineVariant),
    "--md-outline": roleHex(MaterialDynamicColors.outlineVariant),
    "--md-mint": hexFromArgb(successPalette.tone(dark ? 80 : 40)),
    "--md-on-mint": hexFromArgb(successPalette.tone(dark ? 20 : 100)),
    "--md-amber": hexFromArgb(warningPalette.tone(dark ? 80 : 40)),
    "--md-on-amber": hexFromArgb(warningPalette.tone(dark ? 20 : 100)),
    "--md-danger": roleHex(MaterialDynamicColors.error),
    "--md-danger-container": roleHex(MaterialDynamicColors.errorContainer),
    "--md-on-danger-container": roleHex(MaterialDynamicColors.onErrorContainer),
  };

  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.scheme = style;
  root.dataset.contrast = contrast;
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  const themeColor = vars["--md-canvas"];
  if (themeColor) {
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas[0]) {
      metas[0].removeAttribute("media");
      metas[0].setAttribute("content", themeColor);
      for (let i = 1; i < metas.length; i++) metas[i].remove();
    }
  }
  try {
    localStorage.setItem(STORAGE_CACHED_VARS, JSON.stringify(vars));
  } catch {
    /* ignore */
  }
}

export const COOKIE_9_PATH = roundedPolygonToPath(
  MaterialShapes.Cookie9Sided,
).toSvgPathData();
export const COOKIE_12_PATH = roundedPolygonToPath(
  MaterialShapes.Cookie12Sided,
).toSvgPathData();
export const SOFT_BURST_PATH = roundedPolygonToPath(
  MaterialShapes.SoftBurst,
).toSvgPathData();

export const SHAPE_PATHS = {
  circle: roundedPolygonToPath(MaterialShapes.Circle).toSvgPathData(),
  square: roundedPolygonToPath(MaterialShapes.Square).toSvgPathData(),
  slanted: roundedPolygonToPath(MaterialShapes.Slanted).toSvgPathData(),
  clover4: roundedPolygonToPath(MaterialShapes.Clover4Leaf).toSvgPathData(),
  softBurst: SOFT_BURST_PATH,
  pentagon: roundedPolygonToPath(MaterialShapes.Pentagon).toSvgPathData(),
  cookie6: roundedPolygonToPath(MaterialShapes.Cookie6Sided).toSvgPathData(),
  cookie12: COOKIE_12_PATH,
  flower: roundedPolygonToPath(MaterialShapes.Flower).toSvgPathData(),
  arch: roundedPolygonToPath(MaterialShapes.Arch).toSvgPathData(),
  ghost: roundedPolygonToPath(MaterialShapes.Ghostish).toSvgPathData(),
  bun: roundedPolygonToPath(MaterialShapes.Bun).toSvgPathData(),
} as const;

export type ShapeName = keyof typeof SHAPE_PATHS;

/** Fritsch-Carlson monotone cubic spline for traffic sparklines. */
export function buildSparkline(
  data: number[],
  minScale = 8192,
): { line: string; area: string } {
  const w = 240;
  const h = 88;
  const padTop = 10;
  const pts = data.length >= 2 ? data : [0, 0];
  const max = Math.max(...pts, minScale);
  const n = pts.length;
  const xs = pts.map((_, i) => (i / (n - 1)) * w);
  const ys = pts.map((v) => h - (v / max) * (h - padTop));

  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    dx.push(xs[i + 1] - xs[i]);
    dy.push(ys[i + 1] - ys[i]);
    m.push(dy[i] / dx[i]);
  }
  const tangents: number[] = [m[0]];
  for (let i = 1; i < n - 1; i += 1) {
    if (m[i - 1] * m[i] <= 0) {
      tangents.push(0);
    } else {
      tangents.push((m[i - 1] + m[i]) / 2);
    }
  }
  tangents.push(m[n - 2]);
  for (let i = 0; i < n - 1; i += 1) {
    if (m[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * m[i];
        tangents[i + 1] = t * b * m[i];
      }
    }
  }

  let path = `M ${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const hStep = dx[i] / 3;
    const cx1 = xs[i] + hStep;
    const cy1 = ys[i] + tangents[i] * hStep;
    const cx2 = xs[i + 1] - hStep;
    const cy2 = ys[i + 1] - tangents[i + 1] * hStep;
    path += ` C ${cx1.toFixed(2)} ${cy1.toFixed(2)}, ${cx2.toFixed(2)} ${cy2.toFixed(2)}, ${xs[i + 1].toFixed(2)} ${ys[i + 1].toFixed(2)}`;
  }
  return {
    line: path,
    area: `${path} L ${w} ${h + 4} L 0 ${h + 4} Z`,
  };
}
