export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";

export interface HsvaColor {
  /** Hue in degrees [0, 360]. */
  h: number;
  /** Saturation percentage [0, 100]. */
  s: number;
  /** Value (brightness) percentage [0, 100]. */
  v: number;
  /** Alpha channel [0, 1]. */
  a: number;
}

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HslaColor {
  h: number;
  s: number;
  l: number;
  a: number;
}

export interface OklchaColor {
  /** Lightness [0, 1]. */
  l: number;
  /** Chroma [0, ~0.4]. */
  c: number;
  /** Hue in degrees [0, 360). */
  h: number;
  /** Alpha [0, 1]. */
  a: number;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeHue(hue: number) {
  const mod = hue % 360;
  return mod < 0 ? mod + 360 : mod;
}

function round(value: number, decimals = 0) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function hsvaToRgba({ h, s, v, a }: HsvaColor): RgbaColor {
  const hue = normalizeHue(h);
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) {
    r1 = c; g1 = x;
  } else if (hue < 120) {
    r1 = x; g1 = c;
  } else if (hue < 180) {
    g1 = c; b1 = x;
  } else if (hue < 240) {
    g1 = x; b1 = c;
  } else if (hue < 300) {
    r1 = x; b1 = c;
  } else {
    r1 = c; b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
    a: round(clamp(a, 0, 1), 2),
  };
}

export function rgbaToHsva({ r, g, b, a }: RgbaColor): HsvaColor {
  const r1 = clamp(r, 0, 255) / 255;
  const g1 = clamp(g, 0, 255) / 255;
  const b1 = clamp(b, 0, 255) / 255;
  const max = Math.max(r1, g1, b1);
  const min = Math.min(r1, g1, b1);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === r1) h = 60 * (((g1 - b1) / delta) % 6);
    else if (max === g1) h = 60 * ((b1 - r1) / delta + 2);
    else h = 60 * ((r1 - g1) / delta + 4);
  }

  return {
    h: normalizeHue(h),
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
    a: round(clamp(a, 0, 1), 2),
  };
}

export function hsvaToHsla({ h, s, v, a }: HsvaColor): HslaColor {
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;
  const l = val * (1 - sat / 2);
  const sl = l === 0 || l === 1 ? 0 : (val - l) / Math.min(l, 1 - l);
  return {
    h: normalizeHue(h),
    s: sl * 100,
    l: l * 100,
    a: round(clamp(a, 0, 1), 2),
  };
}

export function hslaToHsva({ h, s, l, a }: HslaColor): HsvaColor {
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const v = lig + sat * Math.min(lig, 1 - lig);
  const sv = v === 0 ? 0 : 2 * (1 - lig / v);
  return {
    h: normalizeHue(h),
    s: sv * 100,
    v: v * 100,
    a: round(clamp(a, 0, 1), 2),
  };
}

function srgbToLinear(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel: number) {
  const c = clamp(channel, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

export function rgbaToOklcha({ r, g, b, a }: RgbaColor): OklchaColor {
  const lr = srgbToLinear(clamp(r, 0, 255) / 255);
  const lg = srgbToLinear(clamp(g, 0, 255) / 255);
  const lb = srgbToLinear(clamp(b, 0, 255) / 255);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const okA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(okA, okB);
  const H = C < 1e-5 ? 0 : normalizeHue((Math.atan2(okB, okA) * 180) / Math.PI);

  return {
    l: clamp(L, 0, 1),
    c: Math.max(0, C),
    h: H,
    a: round(clamp(a, 0, 1), 2),
  };
}

export function oklchaToRgba({ l, c, h, a }: OklchaColor): RgbaColor {
  const L = clamp(l, 0, 1);
  const C = Math.max(0, c);
  const rad = (normalizeHue(h) * Math.PI) / 180;
  const okA = C * Math.cos(rad);
  const okB = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * okA + 0.2158037573 * okB;
  const m_ = L - 0.1055613458 * okA - 0.0638541728 * okB;
  const s_ = L - 0.0894841775 * okA - 1.291485548 * okB;

  const l3 = l_ ** 3;
  const m3 = m_ ** 3;
  const s3 = s_ ** 3;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return {
    r: Math.round(linearToSrgb(lr) * 255),
    g: Math.round(linearToSrgb(lg) * 255),
    b: Math.round(linearToSrgb(lb) * 255),
    a: round(clamp(a, 0, 1), 2),
  };
}

function toHexByte(value: number) {
  return clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0").toUpperCase();
}

function formatAlpha(alpha: number) {
  const rounded = round(clamp(alpha, 0, 1), 2);
  return String(rounded);
}

export function formatColor(hsva: HsvaColor, format: ColorFormat, includeAlpha = true): string {
  const alpha = includeAlpha ? round(clamp(hsva.a, 0, 1), 2) : 1;
  const hasAlpha = includeAlpha && alpha < 1;

  if (format === "hex") {
    const rgba = hsvaToRgba({ ...hsva, a: alpha });
    const base = `#${toHexByte(rgba.r)}${toHexByte(rgba.g)}${toHexByte(rgba.b)}`;
    return hasAlpha ? `${base}${toHexByte(alpha * 255)}` : base;
  }

  if (format === "rgb") {
    const rgba = hsvaToRgba({ ...hsva, a: alpha });
    return hasAlpha
      ? `rgb(${rgba.r} ${rgba.g} ${rgba.b} / ${formatAlpha(alpha)})`
      : `rgb(${rgba.r} ${rgba.g} ${rgba.b})`;
  }

  if (format === "hsl") {
    const hsla = hsvaToHsla({ ...hsva, a: alpha });
    const h = Math.round(hsla.h);
    const s = Math.round(hsla.s);
    const l = Math.round(hsla.l);
    return hasAlpha ? `hsl(${h} ${s}% ${l}% / ${formatAlpha(alpha)})` : `hsl(${h} ${s}% ${l}%)`;
  }

  const oklch = rgbaToOklcha(hsvaToRgba({ ...hsva, a: alpha }));
  const lPct = round(oklch.l * 100, 1);
  const chroma = round(oklch.c, 3);
  const hue = round(oklch.h, 1);
  return hasAlpha
    ? `oklch(${lPct}% ${chroma} ${hue} / ${formatAlpha(alpha)})`
    : `oklch(${lPct}% ${chroma} ${hue})`;
}

export function hsvaToCssRgba(hsva: HsvaColor): string {
  const { r, g, b, a } = hsvaToRgba(hsva);
  return `rgba(${r}, ${g}, ${b}, ${formatAlpha(a)})`;
}

function parseAlphaToken(raw: string | undefined): number | null {
  if (raw === undefined) return 1;
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    const num = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(num) ? clamp(num / 100, 0, 1) : null;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? clamp(num, 0, 1) : null;
}

function parsePercentOrNumber(token: string, maxIfNumber: number): number | null {
  const trimmed = token.trim();
  if (trimmed.endsWith("%")) {
    const num = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(num) ? clamp(num, 0, 100) / 100 : null;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? clamp(num / maxIfNumber, 0, 1) : null;
}

function parseAngleToken(token: string): number | null {
  const trimmed = token.trim().toLowerCase();
  if (trimmed === "none") return 0;
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/.exec(trimmed);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return null;
  const unit = match[2] ?? "deg";
  if (unit === "rad") return normalizeHue((num * 180) / Math.PI);
  if (unit === "grad") return normalizeHue(num * 0.9);
  if (unit === "turn") return normalizeHue(num * 360);
  return normalizeHue(num);
}

function splitCssArgs(body: string): { channels: string[]; alpha?: string } | null {
  const slashParts = body.split("/");
  if (slashParts.length > 2) return null;
  const left = slashParts[0].trim();
  const alpha = slashParts[1]?.trim();

  const channels = left.includes(",")
    ? left.split(",").map((part) => part.trim()).filter(Boolean)
    : left.split(/\s+/).filter(Boolean);

  if (alpha === undefined && channels.length === 4) {
    return { channels: channels.slice(0, 3), alpha: channels[3] };
  }
  if (channels.length !== 3) return null;
  return { channels, alpha };
}

export function parseColor(input: string): HsvaColor | null {
  const raw = input.trim();
  if (!raw) return null;

  // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa (with or without leading #)
  const hexMatch = /^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(raw);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("");
    }
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return rgbaToHsva({ r, g, b, a });
  }

  const fnMatch = /^(rgba?|hsla?|oklch)\(([^)]+)\)$/i.exec(raw);
  if (!fnMatch) return null;
  const fn = fnMatch[1].toLowerCase();
  const parsed = splitCssArgs(fnMatch[2]);
  if (!parsed) return null;
  const alpha = parseAlphaToken(parsed.alpha);
  if (alpha === null) return null;

  if (fn === "rgb" || fn === "rgba") {
    const r = parsePercentOrNumber(parsed.channels[0], 255);
    const g = parsePercentOrNumber(parsed.channels[1], 255);
    const b = parsePercentOrNumber(parsed.channels[2], 255);
    if (r === null || g === null || b === null) return null;
    return rgbaToHsva({ r: r * 255, g: g * 255, b: b * 255, a: alpha });
  }

  if (fn === "hsl" || fn === "hsla") {
    const h = parseAngleToken(parsed.channels[0]);
    const s = parsePercentOrNumber(parsed.channels[1], 100);
    const l = parsePercentOrNumber(parsed.channels[2], 100);
    if (h === null || s === null || l === null) return null;
    return hslaToHsva({ h, s: s * 100, l: l * 100, a: alpha });
  }

  if (fn === "oklch") {
    const l = parsePercentOrNumber(parsed.channels[0], 1);
    const cToken = parsed.channels[1].trim();
    const c = cToken.endsWith("%")
      ? (Number.parseFloat(cToken.slice(0, -1)) / 100) * 0.4
      : Number.parseFloat(cToken);
    const h = parseAngleToken(parsed.channels[2]);
    if (l === null || !Number.isFinite(c) || c < 0 || h === null) return null;
    return rgbaToHsva(oklchaToRgba({ l, c, h, a: alpha }));
  }

  return null;
}

export function colorsMatch(a: HsvaColor, b: HsvaColor): boolean {
  const ra = hsvaToRgba(a);
  const rb = hsvaToRgba(b);
  return ra.r === rb.r && ra.g === rb.g && ra.b === rb.b && Math.abs(ra.a - rb.a) < 0.015;
}
