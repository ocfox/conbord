import {
  type DynamicColor,
  Hct,
  MaterialDynamicColors,
  SchemeContent,
  SchemeMonochrome,
  SchemeTonalSpot,
  TonalPalette,
  argbFromHex,
  hexFromArgb,
} from "@material/material-color-utilities";

export type AccentPreset =
  | "blue"
  | "iris"
  | "teal"
  | "sage"
  | "rose"
  | "amber"
  | "slate";

export type ColorStyle = "vivid" | "tinted" | "soft" | "monochrome";

export const ACCENT_PRESETS: { id: AccentPreset; label: string; color: string }[] = [
  { id: "blue", label: "Blue", color: "#2574f5" },
  { id: "iris", label: "Iris", color: "#6d56f5" },
  { id: "teal", label: "Teal", color: "#0d9488" },
  { id: "sage", label: "Sage", color: "#2f7d4a" },
  { id: "rose", label: "Rose", color: "#d84365" },
  { id: "amber", label: "Amber", color: "#c97a10" },
  { id: "slate", label: "Slate", color: "#4b5563" },
];

export const COLOR_STYLES: { id: ColorStyle; label: string }[] = [
  { id: "vivid", label: "Vivid" },
  { id: "tinted", label: "Tinted" },
  { id: "soft", label: "Soft" },
  { id: "monochrome", label: "Mono" },
];

export const DEFAULT_SEED = "#2574f5";

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

export function normalizeSeed(value: string | null | undefined): string {
  if (!value) return DEFAULT_SEED;
  if (HEX_COLOR_RE.test(value)) return value.toLowerCase();
  const preset = ACCENT_PRESETS.find((p) => p.id === value);
  return preset ? preset.color : DEFAULT_SEED;
}

const SURFACE_CHROMA = 3.0;
const PAPER_CHROMA = 1.5;
const TINT_DIVISOR = 6.0;
const MAX_TINT_CHROMA = 10.0;
const PRIMARY_CONTAINER_CHROMA = 48.0;
const DARK_ON_SURFACE_TONE = 97;
const DARK_CARD_TONE = 15.0;
const DARK_BLOCK_TONE = 21.0;
const DARK_INSET_TONE = 27.0;
const DARK_INSET_HIGH_TONE = 32.0;
const MIN_ACCENT_TONE = 35.0;
const MAX_ACCENT_TONE = 60.0;
const DARK_ACCENT_LIFT = 3.0;
const MIN_DARK_ACCENT_TONE = 50.0;
const MAX_DARK_ACCENT_TONE = 75.0;

const SUCCESS_PALETTE = TonalPalette.fromInt(0xff4caf50);
const WARNING_PALETTE = TonalPalette.fromInt(0xffff9800);

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function accentOf(seedHex: string, dark: boolean): { primary: string; onPrimary: string } {
  const source = Hct.fromInt(argbFromHex(seedHex));
  const tone = dark
    ? clamp(source.tone + DARK_ACCENT_LIFT, MIN_DARK_ACCENT_TONE, MAX_DARK_ACCENT_TONE)
    : clamp(source.tone, MIN_ACCENT_TONE, MAX_ACCENT_TONE);
  const primary =
    tone === source.tone
      ? seedHex
      : hexFromArgb(Hct.from(source.hue, source.chroma, tone).toInt());
  const onPrimary =
    tone <= MAX_ACCENT_TONE
      ? "#ffffff"
      : hexFromArgb(TonalPalette.fromHueAndChroma(source.hue, source.chroma).tone(10));
  return { primary, onPrimary };
}

/**
 * Compute and apply Material 3 HCT color tokens onto :root, following prism_ui/lib/color.dart.
 */
export function applyMd3Theme(seedHex: string, dark: boolean, style: ColorStyle) {
  const safeSeed = normalizeSeed(seedHex);
  const source = Hct.fromInt(argbFromHex(safeSeed));
  const scheme =
    style === "soft"
      ? new SchemeTonalSpot(source, dark, 0.0)
      : style === "monochrome"
        ? new SchemeMonochrome(source, dark, 0.0)
        : new SchemeContent(source, dark, 0.0);

  const primaryPalette = scheme.primaryPalette;
  const containerPalette = TonalPalette.fromHueAndChroma(
    primaryPalette.hue,
    Math.min(primaryPalette.chroma, PRIMARY_CONTAINER_CHROMA),
  );
  const tint =
    style === "tinted" ? Math.min(source.chroma / TINT_DIVISOR, MAX_TINT_CHROMA) : null;

  const neutral = (role: DynamicColor, maxChroma: number, darkTone?: number): string => {
    const palette = role.palette(scheme);
    const tone = (dark ? darkTone : undefined) ?? role.getTone(scheme);
    const chroma = tint ?? Math.min(palette.chroma, maxChroma);
    return hexFromArgb(Hct.from(palette.hue, chroma, tone).toInt());
  };

  const roleHex = (role: DynamicColor): string => hexFromArgb(role.getArgb(scheme));
  const paperChroma = dark ? SURFACE_CHROMA : PAPER_CHROMA;

  const isVivid = style === "vivid" || style === "tinted";
  const mainAccent = isVivid ? accentOf(safeSeed, dark) : null;
  const primary = mainAccent?.primary ?? roleHex(MaterialDynamicColors.primary);
  const onPrimary = mainAccent?.onPrimary ?? roleHex(MaterialDynamicColors.onPrimary);

  const success = isVivid
    ? accentOf("#34c759", dark)
    : {
        primary: hexFromArgb(SUCCESS_PALETTE.tone(dark ? 80 : 40)),
        onPrimary: hexFromArgb(SUCCESS_PALETTE.tone(dark ? 20 : 100)),
      };
  const warning = isVivid
    ? accentOf("#ff8d28", dark)
    : {
        primary: hexFromArgb(WARNING_PALETTE.tone(dark ? 80 : 40)),
        onPrimary: hexFromArgb(WARNING_PALETTE.tone(dark ? 20 : 100)),
      };

  const vars: Record<string, string> = {
    "--md-seed": safeSeed,
    "--md-primary": primary,
    "--md-on-primary": onPrimary,
    "--md-primary-container": hexFromArgb(containerPalette.tone(dark ? 30 : 90)),
    "--md-on-primary-container": hexFromArgb(containerPalette.tone(dark ? 90 : 30)),

    "--md-canvas": dark
      ? neutral(MaterialDynamicColors.surfaceContainerLow, SURFACE_CHROMA)
      : neutral(MaterialDynamicColors.surfaceContainer, paperChroma),
    "--md-sidebar": dark
      ? neutral(MaterialDynamicColors.surfaceContainerLow, SURFACE_CHROMA, 12)
      : neutral(MaterialDynamicColors.surfaceContainerHigh, SURFACE_CHROMA),
    "--md-surface": dark
      ? neutral(MaterialDynamicColors.surfaceContainer, SURFACE_CHROMA, DARK_CARD_TONE)
      : neutral(MaterialDynamicColors.surfaceContainerLowest, SURFACE_CHROMA),
    "--md-surface-low": dark
      ? neutral(MaterialDynamicColors.surfaceContainerHigh, SURFACE_CHROMA, DARK_BLOCK_TONE)
      : neutral(MaterialDynamicColors.surfaceContainerLow, SURFACE_CHROMA),
    "--md-surface-high": dark
      ? neutral(MaterialDynamicColors.surfaceContainerHighest, SURFACE_CHROMA, DARK_INSET_TONE)
      : neutral(MaterialDynamicColors.surfaceContainerHigh, SURFACE_CHROMA),
    "--md-surface-highest": dark
      ? neutral(MaterialDynamicColors.surfaceContainerHighest, SURFACE_CHROMA, DARK_INSET_HIGH_TONE)
      : neutral(MaterialDynamicColors.surfaceContainerHighest, SURFACE_CHROMA),

    "--md-on-surface": dark
      ? hexFromArgb(MaterialDynamicColors.onSurface.palette(scheme).tone(DARK_ON_SURFACE_TONE))
      : roleHex(MaterialDynamicColors.onSurface),
    "--md-on-surface-muted": roleHex(MaterialDynamicColors.onSurfaceVariant),
    "--md-on-surface-subtle": roleHex(MaterialDynamicColors.outline),

    "--md-mint": success.primary,
    "--md-on-mint": success.onPrimary,
    "--md-amber": warning.primary,
    "--md-on-amber": warning.onPrimary,
    "--md-danger": roleHex(MaterialDynamicColors.error),
    "--md-danger-container": roleHex(MaterialDynamicColors.errorContainer),
  };

  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}

/** Generate a smooth n-sided MD3 Expressive cookie path inside 0..100 box. */
export function cookiePath(sides: number, amplitude: number, radius = 44): string {
  const steps = sides * 16;
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const r = radius * (1 + amplitude * Math.cos(sides * a));
    pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
  }
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i += 1) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return `${d} Z`;
}

export const COOKIE_9_PATH = cookiePath(9, 0.088, 44.5);
export const COOKIE_12_PATH = cookiePath(12, 0.072, 46);

/** Fritsch-Carlson monotone cubic spline matching FlClash LineChart.monotone. */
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
