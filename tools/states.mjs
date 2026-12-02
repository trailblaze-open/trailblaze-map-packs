// India's states and union territories as separate region files, for
// `pmtiles extract --region`: from osmium's GeoJSON export of the
// admin_level=4 boundaries (see .github/workflows/monthly.yml).
//   node tools/states.mjs states.geojson regions/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** A safe file name: "Andaman and Nicobar Islands" -> "andaman-and-nicobar-islands". */
export const slug = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Each state's outline: {name, slug, feature}, the largest if a name repeats. */
export function statesFrom(collection) {
  const byName = new Map();
  for (const f of collection.features || []) {
    const p = f.properties || {};
    if (p.admin_level !== '4' || p.boundary !== 'administrative') continue;
    if (!['Polygon', 'MultiPolygon'].includes(f.geometry?.type)) continue;
    // Only India's 36 states and union territories (official IN-xx codes):
    // not neighbours' provinces, nor border fragments mapped at this level.
    if (!/^IN-[A-Z]{2}$/.test(p['ISO3166-2'] || '')) continue;
    const name = p['name:en'] || p.name;
    if (!name) continue;
    const size = JSON.stringify(f.geometry).length;
    const had = byName.get(name);
    if (!had || size > had.size) byName.set(name, { name, code: p['ISO3166-2'], slug: slug(name), size, feature: { type: 'Feature', properties: { name }, geometry: f.geometry } });
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Boxes for the states whose border can't be built from India's extract
 * (it runs through disputed or clipped areas): a rectangle round the state,
 * cut with `--bbox` instead of `--region`. [west, south, east, north].
 */
export const FALLBACK_BBOX = {
  'IN-LA': { name: 'Ladakh', bbox: [75.2, 32.2, 80.4, 36.0] },
  'IN-JK': { name: 'Jammu and Kashmir', bbox: [73.2, 32.2, 77.0, 35.2] },
  'IN-AR': { name: 'Arunachal Pradesh', bbox: [91.5, 26.6, 97.5, 29.5] },
};

/** The fallbacks still needed after the borders that were built ([found] codes). */
export function fallbacksFor(found) {
  return Object.entries(FALLBACK_BBOX)
    .filter(([code]) => !found.has(code))
    .map(([code, s]) => ({ code, name: s.name, slug: slug(s.name), bbox: s.bbox }));
}

/** The box around a geometry: [west, south, east, north]. */
export function bboxOf(geometry) {
  let w = 180, s = 90, e = -180, n = -90;
  const walk = (c) => {
    if (typeof c[0] === 'number') {
      w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]);
    } else c.forEach(walk);
  };
  walk(geometry.coordinates);
  return [w, s, e, n].map((v) => Math.round(v * 1e4) / 1e4);
}

if (process.argv[1]?.endsWith('states.mjs')) {
  const [input, out = 'regions'] = process.argv.slice(2);
  const states = statesFrom(JSON.parse(readFileSync(input, 'utf8')));
  mkdirSync(out, { recursive: true });
  const list = [];
  for (const s of states) {
    writeFileSync(join(out, `${s.slug}.geojson`), JSON.stringify({ type: 'FeatureCollection', features: [s.feature] }));
    list.push({ name: s.name, code: s.code, slug: s.slug, bbox: bboxOf(s.feature.geometry) });
  }
  // Borders that couldn't be built: a box each, cut by bbox (see monthly.yml).
  const boxes = fallbacksFor(new Set(states.map((s) => s.code)));
  for (const b of boxes) {
    writeFileSync(join(out, `${b.slug}.bbox`), b.bbox.join(','));
    list.push({ name: b.name, code: b.code, slug: b.slug, bbox: b.bbox, approximate: true });
  }
  writeFileSync(join(out, 'states.json'), JSON.stringify(list, null, 2));
  console.log(`${states.length} states and union territories by border, ${boxes.length} by box${boxes.length ? ` (${boxes.map((b) => b.name).join(', ')})` : ''}`);
}
