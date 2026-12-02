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
    // Only India's: the extract also holds pieces of neighbours' provinces.
    if (p['ISO3166-2'] && !p['ISO3166-2'].startsWith('IN-')) continue;
    const name = p['name:en'] || p.name;
    if (!name) continue;
    const size = JSON.stringify(f.geometry).length;
    const had = byName.get(name);
    if (!had || size > had.size) byName.set(name, { name, slug: slug(name), size, feature: { type: 'Feature', properties: { name }, geometry: f.geometry } });
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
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
    list.push({ name: s.name, slug: s.slug, bbox: bboxOf(s.feature.geometry) });
  }
  writeFileSync(join(out, 'states.json'), JSON.stringify(list, null, 2));
  console.log(`${states.length} states and union territories`);
}
