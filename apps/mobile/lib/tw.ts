/**
 * Tailwind → React Native style resolver.
 *
 * Mobile screens reuse the exact class strings from the web app (`apps/latest web`) so
 * fonts, sizes, line heights, colours, borders, radii, spacing and gradients stay 1:1.
 * Values mirror Tailwind v4 defaults plus the web theme in `src/styles.css`.
 *
 * Phone rules: `sm:`/`md:`/`lg:` (≥640px) never apply on a phone; `min-[Npx]:` and
 * `@min-[Npx]:` apply when the window is at least N wide. State variants (hover, focus,
 * group-open, aria-*) are ignored; `disabled:` is handled by the button components.
 */
import { Platform, type TextStyle, type ViewStyle } from "react-native";

export const twColors: Record<string, string> = {
  background: "#EAE8E2",
  foreground: "#000000",
  card: "#FFFFFF",
  "card-foreground": "#000000",
  popover: "#FFFFFF",
  "popover-foreground": "#000000",
  primary: "#E00B10",
  "primary-foreground": "#FFFFFF",
  secondary: "#F2BDC2",
  "secondary-foreground": "#000000",
  muted: "#FFEFF0",
  "muted-foreground": "#4D4D4D",
  accent: "#E00B10",
  "accent-foreground": "#FFFFFF",
  destructive: "#E00B10",
  "destructive-foreground": "#FFFFFF",
  border: "rgba(0,0,0,0.1)",
  input: "rgba(0,0,0,0.14)",
  ring: "rgba(224,11,16,0.45)",
  lime: "#F2BDC2",
  "lime-foreground": "#000000",
  "brand-pink": "#F2BDC2",
  "brand-red": "#E00B10",
  "brand-white": "#FFFFFF",
  white: "#FFFFFF",
  black: "#000000",
  transparent: "transparent",
};

/** `#RRGGBB` or `rgba(...)` with an extra Tailwind `/NN` opacity multiplier. */
export function alpha(color: string, opacity: number): string {
  if (color === "transparent") return color;
  const rgba = color.match(/^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/);
  if (rgba) return `rgba(${rgba[1]},${rgba[2]},${rgba[3]},${Number(rgba[4]) * opacity})`;
  const hex = color.replace("#", "");
  const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${opacity})`;
}

function colorValue(token: string, currentColor?: string): string | null {
  const [name, op] = token.split("/");
  if (!name) return null;
  let base: string | undefined;
  const arbitrary = name.match(/^\[(?:color:var\(--)?([^\])]+)\)?\]$/);
  if (arbitrary) base = twColors[arbitrary[1]!] ?? arbitrary[1];
  else if (name === "current") base = currentColor ?? "#000000";
  else base = twColors[name];
  if (!base) return null;
  if (op === undefined) return base;
  const n = op.startsWith("[") ? Number(op.slice(1, -1)) : Number(op) / 100;
  return Number.isFinite(n) ? alpha(base, n) : base;
}

const TEXT_SIZES: Record<string, [number, number]> = {
  xs: [12, 16], sm: [14, 20], base: [16, 24], lg: [18, 28], xl: [20, 28], "2xl": [24, 32],
  "3xl": [30, 36], "4xl": [36, 40], "5xl": [48, 48], "6xl": [60, 60], "7xl": [72, 72],
};
const RADII: Record<string, number> = {
  none: 0, xs: 2, sm: 12, "": 16, md: 14, lg: 16, xl: 20, "2xl": 24, "3xl": 28, "4xl": 32, full: 9999,
};
const TRACKING: Record<string, number> = { tighter: -0.05, tight: -0.025, normal: 0, wide: 0.025, wider: 0.05, widest: 0.1 };
const LEADING: Record<string, number> = { none: 1, tight: 1.25, snug: 1.375, normal: 1.5, relaxed: 1.625, loose: 2 };
const WEIGHTS: Record<string, number> = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
const MAX_W: Record<string, number> = { xs: 320, sm: 384, md: 448, lg: 512, xl: 576, "2xl": 672, "3xl": 768, "4xl": 896, "5xl": 1024 };

const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }) as string;

/** Pick the loaded font file that matches the CSS family + weight a browser would use. */
export function fontFile(family: "sans" | "heading" | "display" | "mono", weight: number): { fontFamily: string; fontWeight?: TextStyle["fontWeight"] } {
  if (family === "mono") return { fontFamily: mono, fontWeight: String(weight) as TextStyle["fontWeight"] };
  if (family === "display") {
    const file = weight >= 800 ? "LeagueSpartan_800ExtraBold" : weight >= 700 ? "LeagueSpartan_700Bold" : weight >= 600 ? "LeagueSpartan_600SemiBold" : "LeagueSpartan_400Regular";
    return { fontFamily: file };
  }
  if (family === "heading") {
    const file = weight >= 700 ? "Raleway_700Bold" : weight >= 600 ? "Raleway_600SemiBold" : weight >= 500 ? "Raleway_500Medium" : weight <= 300 ? "Raleway_300Light" : "Raleway_400Regular";
    return { fontFamily: file };
  }
  const file = weight >= 700 ? "OpenSans_700Bold" : weight >= 600 ? "OpenSans_600SemiBold" : weight >= 500 ? "OpenSans_500Medium" : "OpenSans_400Regular";
  return { fontFamily: file };
}

/** Text properties that cascade (CSS inheritance), kept separate from box styles. */
export type TextProps = {
  family?: "sans" | "heading" | "display" | "mono";
  weight?: number;
  size?: number;
  lineHeight?: number; // absolute px
  lineHeightRatio?: number; // unitless, scales with size
  trackingEm?: number;
  color?: string;
  italic?: boolean;
  transform?: TextStyle["textTransform"];
  align?: TextStyle["textAlign"];
  underline?: boolean;
  /** important (`!`) size/leading/tracking that PageLogoRow headings must not override */
  important?: { size?: boolean; lineHeight?: boolean; tracking?: boolean };
};

export type Resolved = {
  view: ViewStyle;
  text: TextProps;
  gradient?: { colors: string[]; start: { x: number; y: number }; end: { x: number; y: number } };
  grid?: { cols: Array<"fr" | "auto">; gap: number; rowGap: number; colGap: number };
  spaceY?: number;
  spaceX?: number;
  divideY?: string;
  divideX?: string;
  icon?: number;
  hidden?: boolean;
  lineClamp?: number;
};

function spacing(raw: string, width: number): number | string | null {
  if (raw === "px") return 1;
  if (raw === "0") return 0;
  if (raw === "auto") return "auto";
  if (raw === "full") return "100%";
  if (/^\d+\/\d+$/.test(raw)) { const [a, b] = raw.split("/").map(Number); return `${(a! / b!) * 100}%`; }
  const arb = raw.match(/^\[(.+)\]$/);
  if (arb) return cssLength(arb[1]!, width);
  const n = Number(raw);
  return Number.isFinite(n) ? n * 4 : null;
}

/** Parses px, rem, em-less lengths, vw, calc(a+b), clamp(min,pref,max). */
export function cssLength(value: string, width: number, fontSize = 16): number | null {
  const v = value.trim().replace(/_/g, " ");
  const clamp = v.match(/^clamp\((.+),(.+),(.+)\)$/);
  if (clamp) {
    const lo = cssLength(clamp[1]!, width, fontSize), mid = cssLength(clamp[2]!, width, fontSize), hi = cssLength(clamp[3]!, width, fontSize);
    if (lo === null || mid === null || hi === null) return null;
    return Math.min(hi, Math.max(lo, mid));
  }
  const calc = v.match(/^calc\((.+)\)$/);
  if (calc) {
    const parts = calc[1]!.split(/\s*([+-])\s*/);
    let total = cssLength(parts[0]!, width, fontSize) ?? 0;
    for (let i = 1; i < parts.length; i += 2) {
      const part = cssLength(parts[i + 1]!, width, fontSize) ?? 0;
      total = parts[i] === "+" ? total + part : total - part;
    }
    return total;
  }
  const m = v.match(/^(-?[\d.]+)(px|rem|em|vw|%)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (m[2] === "rem") return n * 16;
  if (m[2] === "em") return n * fontSize;
  if (m[2] === "vw") return (n / 100) * width;
  return n;
}

function applies(variant: string, width: number): boolean {
  if (!variant) return true;
  const min = variant.match(/^@?min-\[(\d+)px\]$/);
  if (min) return width >= Number(min[1]);
  const max = variant.match(/^@?max-\[(\d+)px\]$/);
  if (max) return width < Number(max[1]);
  if (variant === "sm" || variant === "md" || variant === "lg" || variant === "xl") return width >= ({ sm: 640, md: 768, lg: 1024, xl: 1280 } as const)[variant];
  if (variant === "motion-safe") return true;
  return false; // hover, focus, disabled, group-*, aria-*, data-*, dark, etc.
}

function gradientDir(dir: string) {
  const map: Record<string, [number, number, number, number]> = {
    r: [0, 0.5, 1, 0.5], l: [1, 0.5, 0, 0.5], b: [0.5, 0, 0.5, 1], t: [0.5, 1, 0.5, 0],
    br: [0, 0, 1, 1], bl: [1, 0, 0, 1], tr: [0, 1, 1, 0], tl: [1, 1, 0, 0],
  };
  const [sx, sy, ex, ey] = map[dir] ?? map.br!;
  return { start: { x: sx, y: sy }, end: { x: ex, y: ey } };
}

const cache = new Map<string, Resolved>();

export function resolve(cls: string | undefined, width: number): Resolved {
  const key = `${width >= 420 ? 420 : width >= 380 ? 380 : width >= 320 ? 320 : 0}|${cls ?? ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Resolved = { view: {}, text: {} };
  const v = out.view as Record<string, unknown>;
  const t = out.text;
  let grad: { dir?: string; from?: string; via?: string; to?: string } | null = null;
  let ringWidth = 0, ringColor: string | null = null;
  let borderWidths: Record<string, number> = {};
  let borderColor: string | null = null;
  let shadow: string | null = null, shadowColor: string | null = null;
  let gap: number | null = null, gapX: number | null = null, gapY: number | null = null;
  let mxAuto = false;
  // Tailwind v4: `leading-*` feeds --tw-leading, which wins over a text size's default leading.
  let leadingSet = false;

  for (const rawToken of (cls ?? "").split(/\s+/).filter(Boolean)) {
    // Variant prefix(es)
    const segments = rawToken.split(/:(?![^[]*\])/);
    const base0 = segments.pop()!;
    if (!segments.every((s) => applies(s, width))) continue;
    let important = false;
    let token = base0;
    if (token.endsWith("!")) { important = true; token = token.slice(0, -1); }
    if (token.startsWith("!")) { important = true; token = token.slice(1); }
    const negative = token.startsWith("-");
    if (negative) token = token.slice(1);
    const sign = negative ? -1 : 1;
    let m: RegExpMatchArray | null;

    // Display / position
    if (token === "hidden" || token === "sr-only") { out.hidden = true; continue; }
    if (token === "block" || token === "inline-block" || token === "contents") { delete (v as { display?: string }).display; out.hidden = false; continue; }
    if (token === "flex" || token === "inline-flex") { v.flexDirection = v.flexDirection ?? "row"; out.hidden = false; continue; }
    if (token === "grid" || token === "inline-grid") { out.grid = out.grid ?? { cols: [], gap: 0, rowGap: 0, colGap: 0 }; out.hidden = false; continue; }
    if (token === "flex-col") { v.flexDirection = "column"; continue; }
    if (token === "flex-col-reverse") { v.flexDirection = "column-reverse"; continue; }
    if (token === "flex-row") { v.flexDirection = "row"; continue; }
    if (token === "flex-wrap") { v.flexWrap = "wrap"; continue; }
    if (token === "flex-1") { v.flex = 1; v.minWidth = 0; continue; }
    if (token === "flex-none") { v.flex = 0; continue; }
    if (token === "shrink-0") { v.flexShrink = 0; continue; }
    if (token === "grow") { v.flexGrow = 1; continue; }
    if (token === "relative" || token === "absolute") { v.position = token; continue; }
    if (token === "fixed" || token === "sticky") { v.position = "absolute"; continue; }
    if (token === "overflow-hidden" || token === "overflow-y-auto" || token === "overflow-auto") { v.overflow = "hidden"; continue; }
    if (token === "inset-0") { v.top = 0; v.right = 0; v.bottom = 0; v.left = 0; continue; }
    if (token === "inset-y-0") { v.top = 0; v.bottom = 0; continue; }
    if (token === "inset-x-0") { v.left = 0; v.right = 0; continue; }
    if ((m = token.match(/^(top|right|bottom|left)-(.+)$/))) { const s = spacing(m[2]!, width); if (s !== null) v[m[1]!] = typeof s === "number" ? s * sign : s; continue; }
    if ((m = token.match(/^z-/))) { continue; }
    if ((m = token.match(/^opacity-(\d+)$/))) { v.opacity = Number(m[1]) / 100; continue; }
    if (token === "aspect-square") { v.aspectRatio = 1; continue; }
    if ((m = token.match(/^aspect-\[(\d+)\/(\d+)\]$/))) { v.aspectRatio = Number(m[1]) / Number(m[2]); continue; }

    // Alignment
    if ((m = token.match(/^items-(start|end|center|stretch|baseline)$/))) { v.alignItems = { start: "flex-start", end: "flex-end" }[m[1]!] ?? m[1]; continue; }
    if ((m = token.match(/^justify-(start|end|center|between|around|evenly)$/))) { v.justifyContent = { start: "flex-start", end: "flex-end", between: "space-between", around: "space-around", evenly: "space-evenly" }[m[1]!] ?? m[1]; continue; }
    if ((m = token.match(/^self-(start|end|center|stretch)$/))) { v.alignSelf = { start: "flex-start", end: "flex-end" }[m[1]!] ?? m[1]; continue; }
    if (token === "place-items-center" || token === "place-content-center") { v.alignItems = "center"; v.justifyContent = "center"; continue; }
    if (token === "mx-auto") { v.alignSelf = "center"; mxAuto = true; continue; }
    if (token === "ml-auto") { v.marginLeft = "auto"; continue; }
    if (token === "mr-auto") { v.marginRight = "auto"; continue; }

    // Grid columns
    if ((m = token.match(/^grid-cols-(\d+)$/))) { out.grid = out.grid ?? { cols: [], gap: 0, rowGap: 0, colGap: 0 }; out.grid.cols = Array.from({ length: Number(m[1]) }, () => "fr"); continue; }
    if ((m = token.match(/^grid-cols-\[(.+)\]$/))) {
      out.grid = out.grid ?? { cols: [], gap: 0, rowGap: 0, colGap: 0 };
      out.grid.cols = m[1]!.split("_").map((c) => (c === "auto" ? "auto" : "fr"));
      continue;
    }
    if (token.startsWith("col-span") || token.startsWith("grid-rows")) continue;

    // Gaps / space
    if ((m = token.match(/^gap-(x-|y-)?(.+)$/))) {
      const s = spacing(m[2]!, width);
      if (typeof s === "number") { if (m[1] === "x-") gapX = s; else if (m[1] === "y-") gapY = s; else gap = s; }
      continue;
    }
    if ((m = token.match(/^space-y-(.+)$/))) { const s = spacing(m[1]!, width); if (typeof s === "number") out.spaceY = s; continue; }
    if ((m = token.match(/^space-x-(.+)$/))) { const s = spacing(m[1]!, width); if (typeof s === "number") out.spaceX = s; continue; }
    if (token === "divide-y") { out.divideY = out.divideY ?? twColors.border; continue; }
    if (token === "divide-x") { out.divideX = out.divideX ?? twColors.border; continue; }
    if ((m = token.match(/^divide-(.+)$/))) { const c = colorValue(m[1]!); if (c) { if (out.divideX) out.divideX = c; out.divideY = out.divideY ? c : out.divideY; if (!out.divideX && !out.divideY) out.divideY = c; } continue; }

    // Padding / margin
    if ((m = token.match(/^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml)-(.+)$/))) {
      const s = spacing(m[2]!, width);
      if (s === null) continue;
      const val = typeof s === "number" ? s * sign : s;
      const key = { p: "padding", px: "paddingHorizontal", py: "paddingVertical", pt: "paddingTop", pr: "paddingRight", pb: "paddingBottom", pl: "paddingLeft", m: "margin", mx: "marginHorizontal", my: "marginVertical", mt: "marginTop", mr: "marginRight", mb: "marginBottom", ml: "marginLeft" }[m[1]!]!;
      v[key] = val;
      continue;
    }

    // Sizing
    if ((m = token.match(/^size-(.+)$/))) { const s = spacing(m[1]!, width); if (s !== null) { v.width = s; v.height = s; out.icon = typeof s === "number" ? s : out.icon; } continue; }
    if ((m = token.match(/^(w|h|min-w|min-h|max-w|max-h)-(.+)$/))) {
      const prop = { w: "width", h: "height", "min-w": "minWidth", "min-h": "minHeight", "max-w": "maxWidth", "max-h": "maxHeight" }[m[1]!]!;
      const raw = m[2]!;
      if (raw === "auto" || raw === "fit" || raw === "none") { delete v[prop]; continue; }
      if (raw === "screen" || raw === "dvh" || raw === "prose") continue;
      if (prop === "maxWidth" && MAX_W[raw]) { v.maxWidth = MAX_W[raw]; continue; }
      const s = spacing(raw, width);
      if (s !== null) v[prop] = s;
      continue;
    }

    // Borders / rings / radius
    if ((m = token.match(/^rounded(?:-(t|b|l|r|tl|tr|bl|br))?(?:-(.+))?$/))) {
      const r = m[2] === undefined ? RADII[""]! : m[2].startsWith("[") ? cssLength(m[2].slice(1, -1), width) ?? 0 : RADII[m[2]];
      if (r === undefined) continue;
      const side = m[1];
      if (!side) v.borderRadius = r;
      else if (side === "t") { v.borderTopLeftRadius = r; v.borderTopRightRadius = r; }
      else if (side === "b") { v.borderBottomLeftRadius = r; v.borderBottomRightRadius = r; }
      continue;
    }
    if ((m = token.match(/^border(?:-(t|b|l|r|x|y))?(?:-(\d+))?$/))) {
      const w = m[2] ? Number(m[2]) : 1;
      const side = m[1];
      if (!side) borderWidths.all = w;
      else if (side === "x") { borderWidths.l = w; borderWidths.r = w; }
      else if (side === "y") { borderWidths.t = w; borderWidths.b = w; }
      else borderWidths[side] = w;
      continue;
    }
    if (token === "border-0") { borderWidths = {}; continue; }
    if ((m = token.match(/^border-(.+)$/))) { const c = colorValue(m[1]!); if (c) borderColor = c; continue; }
    if ((m = token.match(/^ring(?:-(\d+))?$/))) { ringWidth = m[1] ? Number(m[1]) : 1; continue; }
    if ((m = token.match(/^ring-(.+)$/))) { const c = colorValue(m[1]!); if (c) ringColor = c; continue; }
    if (token.startsWith("outline") || token.startsWith("ring-offset")) continue;

    // Shadows
    if ((m = token.match(/^shadow(?:-(sm|md|lg|xl|2xl|none))?$/))) { shadow = m[1] ?? "base"; continue; }
    if ((m = token.match(/^shadow-(.+)$/))) { const c = colorValue(m[1]!); if (c) shadowColor = c; continue; }

    // Backgrounds and gradients
    if ((m = token.match(/^bg-linear-to-(\w+)$/)) || (m = token.match(/^bg-gradient-to-(\w+)$/))) { grad = { ...(grad ?? {}), dir: m[1]! }; continue; }
    if ((m = token.match(/^(from|via|to)-(.+)$/))) { const c = colorValue(m[2]!); if (c) grad = { ...(grad ?? {}), [m[1]!]: c }; continue; }
    if ((m = token.match(/^bg-(.+)$/))) { const c = colorValue(m[1]!); if (c) v.backgroundColor = c; continue; }

    // Typography
    if ((m = token.match(/^text-(xs|sm|base|lg|xl|[2-7]xl)$/))) { const [s, lh] = TEXT_SIZES[m[1]!]!; t.size = s; if (!leadingSet) { t.lineHeightRatio = lh / s; t.lineHeight = undefined; } if (important) t.important = { ...t.important, size: true }; continue; }
    if ((m = token.match(/^text-\[(.+)\]$/))) {
      const inner = m[1]!;
      const c = colorValue(`[${inner}]`);
      if (c && !/\d(px|rem|vw)|clamp|calc/.test(inner)) { t.color = c; continue; }
      const s = cssLength(inner, width);
      if (s !== null) { t.size = s; if (important) t.important = { ...t.important, size: true }; }
      continue;
    }
    if ((m = token.match(/^text-(left|center|right|justify)$/))) { t.align = m[1] as TextStyle["textAlign"]; continue; }
    if ((m = token.match(/^text-(.+)$/))) { const c = colorValue(m[1]!, t.color); if (c) t.color = c; continue; }
    if ((m = token.match(/^font-(sans|heading|display|mono)$/))) { t.family = m[1] as TextProps["family"]; continue; }
    if ((m = token.match(/^font-(\w+)$/)) && WEIGHTS[m[1]!]) { t.weight = WEIGHTS[m[1]!]; continue; }
    if (token === "italic") { t.italic = true; continue; }
    if (token === "not-italic") { t.italic = false; continue; }
    if (token === "uppercase" || token === "lowercase" || token === "capitalize") { t.transform = token; continue; }
    if (token === "normal-case") { t.transform = "none"; continue; }
    if (token === "underline") { t.underline = true; continue; }
    if ((m = token.match(/^tracking-(.+)$/))) {
      const raw = m[1]!;
      const em = TRACKING[raw] ?? (raw.startsWith("[") ? Number(raw.slice(1, -1).replace("em", "")) : NaN);
      if (Number.isFinite(em)) { t.trackingEm = em * sign; if (important) t.important = { ...t.important, tracking: true }; }
      continue;
    }
    if ((m = token.match(/^leading-(.+)$/))) {
      const raw = m[1]!;
      leadingSet = true;
      if (LEADING[raw] !== undefined) { t.lineHeightRatio = LEADING[raw]; t.lineHeight = undefined; }
      else if (raw.startsWith("[")) {
        const inner = raw.slice(1, -1);
        const n = Number(inner);
        if (Number.isFinite(n)) { t.lineHeightRatio = n; t.lineHeight = undefined; }
        else { const px = cssLength(inner, width); if (px !== null) { t.lineHeight = px; t.lineHeightRatio = undefined; } }
      } else { const n = Number(raw); if (Number.isFinite(n)) { t.lineHeight = n * 4; t.lineHeightRatio = undefined; } }
      if (important) t.important = { ...t.important, lineHeight: true };
      continue;
    }
    if (token === "truncate") { out.lineClamp = 1; continue; }
    if ((m = token.match(/^line-clamp-(\d+)$/))) { out.lineClamp = Number(m[1]); continue; }
  }

  // Ring + border → RN border (rings sit outside in CSS; in RN they become the border).
  const hasBorder = Object.keys(borderWidths).length > 0;
  if (ringWidth > 0) {
    v.borderWidth = ringWidth;
    v.borderColor = ringColor ?? alpha(twColors.ring!, 1);
  } else if (hasBorder) {
    if (borderWidths.all !== undefined) v.borderWidth = borderWidths.all;
    if (borderWidths.t !== undefined) v.borderTopWidth = borderWidths.t;
    if (borderWidths.b !== undefined) v.borderBottomWidth = borderWidths.b;
    if (borderWidths.l !== undefined) v.borderLeftWidth = borderWidths.l;
    if (borderWidths.r !== undefined) v.borderRightWidth = borderWidths.r;
    v.borderColor = borderColor ?? twColors.border;
  }
  if (shadow && shadow !== "none") {
    const s = { sm: [1, 2, 0.05, 1], base: [1, 3, 0.1, 2], md: [4, 6, 0.1, 3], lg: [10, 15, 0.1, 6], xl: [20, 25, 0.1, 10], "2xl": [25, 50, 0.25, 16] }[shadow] ?? [1, 3, 0.1, 2];
    v.shadowColor = shadowColor ? shadowColor.replace(/rgba\((\d+),(\d+),(\d+),[\d.]+\)/, "rgb($1,$2,$3)") : "#000";
    v.shadowOffset = { width: 0, height: s[0] };
    v.shadowRadius = s[1]! / 2;
    v.shadowOpacity = shadowColor ? Math.min(0.35, (Number(shadowColor.match(/,([\d.]+)\)$/)?.[1] ?? 0.2))) : s[2];
    v.elevation = s[3];
  }
  if (grad && (grad.from || grad.to)) {
    const from = grad.from ?? "rgba(255,255,255,0)";
    const to = grad.to ?? alpha(from.startsWith("#") ? from : "#FFFFFF", 0);
    out.gradient = { colors: grad.via ? [from, grad.via, to] : [from, to], ...gradientDir(grad.dir ?? "br") };
  }
  if (gap !== null || gapX !== null || gapY !== null) {
    const row = gapY ?? gap ?? 0, col = gapX ?? gap ?? 0;
    if (out.grid) { out.grid.rowGap = row; out.grid.colGap = col; out.grid.gap = gap ?? 0; }
    else { v.rowGap = row; v.columnGap = col; }
  }
  // `mx-auto` on a block centres it at its max width; an un-sized block still fills the row.
  if (mxAuto && v.width === undefined && v.height === undefined) v.width = "100%";
  if (out.spaceY !== undefined && !out.grid) v.rowGap = out.spaceY;
  if (out.spaceX !== undefined && !out.grid) v.columnGap = out.spaceX;
  cache.set(key, out);
  return out;
}

/** CSS inheritance: child text props override the parent's. */
export function mergeText(parent: TextProps, child: TextProps): TextProps {
  const merged: TextProps = { ...parent };
  for (const [k, value] of Object.entries(child) as Array<[keyof TextProps, unknown]>) {
    if (value !== undefined) (merged as Record<string, unknown>)[k] = value;
  }
  // CSS inheritance: a ratio set by the child replaces an inherited px value and vice versa.
  if (child.lineHeightRatio !== undefined && child.lineHeight === undefined) merged.lineHeight = undefined;
  if (child.lineHeight !== undefined && child.lineHeightRatio === undefined) merged.lineHeightRatio = undefined;
  merged.important = { ...parent.important, ...child.important };
  return merged;
}

/** Root `body` styles from the web: Open Sans 16px, Tailwind preflight line-height 1.5, black. */
export const ROOT_TEXT: TextProps = { family: "sans", weight: 400, size: 16, lineHeightRatio: 1.5, color: "#000000" };

export function textStyle(p: TextProps): TextStyle {
  const size = p.size ?? 16;
  const font = fontFile(p.family ?? "sans", p.weight ?? 400);
  const lineHeight = p.lineHeight ?? Math.round(size * (p.lineHeightRatio ?? 1.5) * 100) / 100;
  const style: Record<string, unknown> = {
    ...font,
    fontSize: size,
    lineHeight,
    color: p.color ?? "#000000",
  };
  if (p.trackingEm) style.letterSpacing = p.trackingEm * size;
  if (p.italic) style.fontStyle = "italic";
  if (p.transform) style.textTransform = p.transform;
  if (p.align) style.textAlign = p.align;
  if (p.underline) style.textDecorationLine = "underline";
  return style as TextStyle;
}
