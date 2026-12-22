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
