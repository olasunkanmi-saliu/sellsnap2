/**
 * generate-tokens.js
 *
 * Converts color-tokens.json and design-tokens.tokens.json
 * into a single CSS custom-properties file (design-tokens.css).
 */

const fs = require("fs");
const path = require("path");

// ── Read source files ────────────────────────────────────────────────
const colorTokens = JSON.parse(
  fs.readFileSync(path.join(__dirname, "color-tokens.json"), "utf8")
);
const designTokens = JSON.parse(
  fs.readFileSync(path.join(__dirname, "design-tokens.tokens.json"), "utf8")
);

// ── Helpers ──────────────────────────────────────────────────────────

function camelToKebab(str) {
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

function slugify(str) {
  return str.trim().replace(/\s+/g, "-").toLowerCase();
}

// ── HSL parsing & interpolation ──────────────────────────────────────

function parseHSL(hslStr) {
  const match = hslStr.match(
    /hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)/
  );
  if (!match) return null;
  return {
    h: parseFloat(match[1]),
    s: parseFloat(match[2]),
    l: parseFloat(match[3]),
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function interpolateHSL(hslA, hslB, t) {
  const a = parseHSL(hslA);
  const b = parseHSL(hslB);
  if (!a || !b) return null;

  const h = Math.round(lerp(a.h, b.h, t));
  const s = Math.round(lerp(a.s, b.s, t));
  const l = Math.round(lerp(a.l, b.l, t));
  return `hsl(${h}, ${s}%, ${l}%)`;
}

// ── Build a flat lookup map for resolving {references} ───────────────
function buildLookup(obj, prefix = "") {
  const map = {};
  for (const [key, value] of Object.entries(obj)) {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      map[currentPath.toLowerCase()] = value;
    } else if (typeof value === "object" && value !== null) {
      Object.assign(map, buildLookup(value, currentPath));
    }
  }
  return map;
}

function getPaletteTones(paletteGroup) {
  const tones = [];
  for (const [key, value] of Object.entries(paletteGroup)) {
    const num = parseFloat(key);
    if (!isNaN(num) && typeof value === "string") {
      tones.push({ tone: num, value });
    }
  }
  tones.sort((a, b) => a.tone - b.tone);
  return tones;
}

function interpolateTone(tones, targetTone) {
  let lower = null;
  let upper = null;
  for (let i = 0; i < tones.length; i++) {
    if (tones[i].tone <= targetTone) lower = tones[i];
    if (tones[i].tone >= targetTone && upper === null) upper = tones[i];
  }
  if (!lower || !upper) return null;
  if (lower.tone === upper.tone) return lower.value;
  const t = (targetTone - lower.tone) / (upper.tone - lower.tone);
  return interpolateHSL(lower.value, upper.value, t);
}

function resolve(ref, lookup, colorTokens) {
  if (typeof ref !== "string") return ref;
  const match = ref.match(/^\{(.+)\}$/);
  if (!match) return ref;
  const refPath = match[1].toLowerCase();
  const resolved = lookup[refPath];
  if (resolved !== undefined) return resolve(resolved, lookup, colorTokens);

  const paletteMatch = refPath.match(/^color\.palette\.([a-z]+)\.(\d+(?:\.\d+)?)$/i);
  if (paletteMatch) {
    const groupName = paletteMatch[1];
    const targetTone = parseFloat(paletteMatch[2]);
    const palette = colorTokens.color.palette;
    const groupKey = Object.keys(palette).find((k) => k.toLowerCase() === groupName);
    if (groupKey) {
      const tones = getPaletteTones(palette[groupKey]);
      const interpolated = interpolateTone(tones, targetTone);
      if (interpolated) return interpolated;
    }
  }
  return `/* unresolved: ${ref} */`;
}

// ── Block Generators ────────────────────────────────────────────────

function colorRoleBlock(roles, lookup, colorTokens) {
  const lines = [];
  for (const [name, ref] of Object.entries(roles)) {
    const varName = `--color-${camelToKebab(name)}`;
    const value = resolve(ref, lookup, colorTokens);
    lines.push(`  ${varName}: ${value};`);
  }
  return lines.join("\n");
}

function typographyBlock(fontData) {
  const lines = [];
  if (!fontData) return "";
  for (const [category, weights] of Object.entries(fontData)) {
    const catSlug = slugify(category);
    for (const [weight, entry] of Object.entries(weights)) {
      if (entry.type !== "custom-fontStyle" || !entry.value) continue;
      const v = entry.value;
      const prefix = `--font-${catSlug}-${slugify(weight)}`;
      lines.push(`  /* ${category} / ${weight} */`);
      lines.push(`  ${prefix}-font-family: "${v.fontFamily}", sans-serif;`);
      lines.push(`  ${prefix}-font-size: ${v.fontSize}px;`);
      lines.push(`  ${prefix}-font-weight: ${v.fontWeight};`);
      lines.push(`  ${prefix}-font-style: ${v.fontStyle};`);
      lines.push(`  ${prefix}-line-height: ${v.lineHeight}px;`);
      lines.push(`  ${prefix}-letter-spacing: ${v.letterSpacing}px;`);
      lines.push(`  ${prefix}-text-transform: ${v.textCase === "none" ? "none" : v.textCase};`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

/**
 * NEW: Simple CSS variable generator for flat objects (Spacing, Radius, Widths)
 */
function simpleBlock(data, prefix) {
  if (!data) return "";
  const lines = [];
  lines.push(`  /* ${prefix.toUpperCase()} */`);
  for (const [key, value] of Object.entries(data)) {
    lines.push(`  --${prefix}-${key}: ${value};`);
  }
  return lines.join("\n");
}

// ── Assemble the CSS ─────────────────────────────────────────────────
const lookup = buildLookup(colorTokens);

const lightColorVars = colorRoleBlock(colorTokens.color.role.light, lookup, colorTokens);
const darkColorVars = colorRoleBlock(colorTokens.color.role.dark, lookup, colorTokens);

// Process all sections from design-tokens.tokens.json
const typographyVars = typographyBlock(designTokens.font);
const spacingVars = simpleBlock(designTokens.spacing, "spacing");
const radiusVars = simpleBlock(designTokens.radius, "radius");
const widthVars = simpleBlock(designTokens.width, "width");
const containerVars = simpleBlock(designTokens.container, "container");
const contentVars = simpleBlock(designTokens.content, "content");

const css = `/* ============================================================
 *  SellSnap Design Tokens
 *  Auto-generated by generate-tokens.js
 * ============================================================ */

:root {
${lightColorVars}
}

[data-theme="dark"] {
${darkColorVars}
}

:root {
${typographyVars}

${spacingVars}

${radiusVars}

${widthVars}

${containerVars}

${contentVars}
}
`;

// ── Write output ─────────────────────────────────────────────────────
const outPath = path.join(__dirname, "design-tokens.css");
fs.writeFileSync(outPath, css, "utf8");

console.log(`\n✅  design-tokens.css generated successfully!`);