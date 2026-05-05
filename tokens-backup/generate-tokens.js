/**
 * generate-tokens.js
 *
 * Converts color-tokens.json and design-tokens.tokens.json
 * into a single CSS custom-properties file (design-tokens.css).
 *
 * Color tokens:
 *   - Primitive palette colors are used only for resolving references.
 *   - Only COLOR ROLES (light & dark) are output as CSS variables.
 *   - Light roles go into :root, dark roles into [data-theme="dark"].
 *   - Missing intermediate tones (e.g. 4, 6, 12, 17, 22, 24) are
 *     interpolated from the two nearest existing tones.
 *
 * Typography tokens:
 *   - Each font style becomes a set of CSS variables in :root.
 *
 * Usage:  node generate-tokens.js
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

/**
 * Convert a camelCase / PascalCase string to kebab-case.
 * "onPrimaryContainer" → "on-primary-container"
 */
function camelToKebab(str) {
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * Normalise a token category name (may contain spaces)
 * "display 2xl" → "display-2xl"
 */
function slugify(str) {
  return str.trim().replace(/\s+/g, "-").toLowerCase();
}

// ── HSL parsing & interpolation ──────────────────────────────────────

/**
 * Parse an HSL string like "hsl(180, 2%, 11%)" into { h, s, l }.
 */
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

/**
 * Linearly interpolate between two numbers.
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Interpolate between two HSL colour strings at factor t (0–1).
 * Returns a new "hsl(…)" string with values rounded to reasonable precision.
 */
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

/**
 * For a palette group (e.g. color.palette.neutral), return the sorted
 * list of numeric tone stops and their HSL values.
 */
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

/**
 * Interpolate a missing tone from the palette's existing tones.
 * Returns an HSL string or null if interpolation isn't possible.
 */
function interpolateTone(tones, targetTone) {
  // Find the two surrounding tones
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

/**
 * Resolve a reference string like "{color.palette.primary.100}"
 * against the lookup map.  If a palette tone is missing, attempt
 * to interpolate it from the two nearest tones in the same palette.
 */
function resolve(ref, lookup, colorTokens) {
  if (typeof ref !== "string") return ref;

  const match = ref.match(/^\{(.+)\}$/);
  if (!match) return ref; // already a literal value

  const refPath = match[1].toLowerCase();
  const resolved = lookup[refPath];

  if (resolved !== undefined) {
    return resolve(resolved, lookup, colorTokens); // may be another reference
  }

  // ── Attempt interpolation for palette references ───────────────
  // Expected format: color.palette.<group>.<tone>
  const paletteMatch = refPath.match(
    /^color\.palette\.([a-z]+)\.(\d+(?:\.\d+)?)$/i
  );
  if (paletteMatch) {
    const groupName = paletteMatch[1]; // e.g. "neutral"
    const targetTone = parseFloat(paletteMatch[2]);

    // Find the palette group (case-insensitive)
    const palette = colorTokens.color.palette;
    const groupKey = Object.keys(palette).find(
      (k) => k.toLowerCase() === groupName
    );

    if (groupKey) {
      const tones = getPaletteTones(palette[groupKey]);
      const interpolated = interpolateTone(tones, targetTone);
      if (interpolated) {
        console.log(`  ✓  Interpolated tone ${groupKey}.${targetTone} → ${interpolated}`);
        return interpolated;
      }
    }
  }

  console.warn(`  ⚠  Could not resolve: ${ref}`);
  return `/* unresolved: ${ref} */`;
}

// ── Color role CSS variables ─────────────────────────────────────────
function colorRoleBlock(roles, lookup, colorTokens) {
  const lines = [];
  for (const [name, ref] of Object.entries(roles)) {
    const varName = `--color-${camelToKebab(name)}`;
    const value = resolve(ref, lookup, colorTokens);
    lines.push(`  ${varName}: ${value};`);
  }
  return lines.join("\n");
}

// ── Typography CSS variables ─────────────────────────────────────────
function typographyBlock(fontData) {
  const lines = [];

  for (const [category, weights] of Object.entries(fontData)) {
    const catSlug = slugify(category);

    for (const [weight, entry] of Object.entries(weights)) {
      // Only process composite font-style entries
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
      lines.push(
        `  ${prefix}-text-transform: ${v.textCase === "none" ? "none" : v.textCase};`
      );
      lines.push(""); // blank line between groups
    }
  }

  return lines.join("\n");
}

// ── Assemble the CSS ─────────────────────────────────────────────────
const lookup = buildLookup(colorTokens);

const lightColorVars = colorRoleBlock(colorTokens.color.role.light, lookup, colorTokens);
const darkColorVars = colorRoleBlock(colorTokens.color.role.dark, lookup, colorTokens);
const typographyVars = typographyBlock(designTokens.font);

const css = `/* ============================================================
 *  SellSnap Design Tokens
 *  Auto-generated by generate-tokens.js
 *  Source files: color-tokens.json, design-tokens.tokens.json
 *  Generated: ${new Date().toISOString()}
 * ============================================================ */


/* ─────────────────────────────────────────────
 *  Color Roles — Light Theme (default)
 * ───────────────────────────────────────────── */
:root {
${lightColorVars}
}


/* ─────────────────────────────────────────────
 *  Color Roles — Dark Theme
 * ───────────────────────────────────────────── */
[data-theme="dark"] {
${darkColorVars}
}


/* ─────────────────────────────────────────────
 *  Typography Tokens
 * ───────────────────────────────────────────── */
:root {
${typographyVars}
}
`;

// ── Write output ─────────────────────────────────────────────────────
const outPath = path.join(__dirname, "design-tokens.css");
fs.writeFileSync(outPath, css, "utf8");

console.log(`\n✅  design-tokens.css generated successfully!`);
console.log(`    → ${outPath}\n`);
