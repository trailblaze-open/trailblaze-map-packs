import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bboxOf, slug, statesFrom } from '../tools/states.mjs';
import { manifest } from '../tools/manifest.mjs';

const square = (w, s, e, n) => ({ type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] });

test("India's states only, by English name, one each", () => {
  const states = statesFrom({ features: [
    { properties: { boundary: 'administrative', admin_level: '4', name: 'পশ্চিমবঙ্গ', 'name:en': 'West Bengal', 'ISO3166-2': 'IN-WB' }, geometry: square(85.8, 21.5, 89.9, 27.2) },
    { properties: { boundary: 'administrative', admin_level: '4', name: 'Kerala', 'ISO3166-2': 'IN-KL' }, geometry: square(74.8, 8.2, 77.4, 12.8) },
    { properties: { boundary: 'administrative', admin_level: '4', name: 'Koshi Province', 'ISO3166-2': 'NP-P1' }, geometry: square(86, 26.5, 88.2, 28) },
    { properties: { boundary: 'administrative', admin_level: '6', name: 'Kolkata' }, geometry: square(88.2, 22.4, 88.5, 22.7) },
    { properties: { boundary: 'administrative', admin_level: '4', name: 'Kerala', 'ISO3166-2': 'IN-KL' }, geometry: square(75, 9, 75.1, 9.1) },
  ] });
  assert.deepEqual(states.map((s) => s.slug), ['kerala', 'west-bengal']);
  assert.deepEqual(bboxOf(states[1].feature.geometry), [85.8, 21.5, 89.9, 27.2]);
  assert.equal(slug('Andaman and Nicobar Islands'), 'andaman-and-nicobar-islands');
});

test('the manifest lists each pack with its size, checksum, area and both places to get it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'packs-'));
  writeFileSync(join(dir, 'india.pmtiles'), 'all');
  writeFileSync(join(dir, 'kerala.pmtiles'), 'kerala!');
  const m = await manifest({ dir, states: [{ slug: 'kerala', name: 'Kerala', bbox: [74.8, 8.2, 77.4, 12.8] }], tag: 'packs-2026-12',
    repo: 'trailblaze-open/trailblaze-map-packs', hf: 'trailblaze-open/trailblaze-map-packs', built: '2026-12-02' });
  assert.equal(m.packs.length, 2);
  const kerala = m.packs.find((p) => p.id === 'kerala');
  assert.equal(kerala.name, 'Kerala');
  assert.equal(kerala.bytes, 7);
  assert.match(kerala.sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(kerala.urls, [
    'https://github.com/trailblaze-open/trailblaze-map-packs/releases/download/packs-2026-12/kerala.pmtiles',
    'https://huggingface.co/datasets/trailblaze-open/trailblaze-map-packs/resolve/main/packs-2026-12/kerala.pmtiles',
  ]);
  assert.equal(m.packs.find((p) => p.id === 'india').name, 'All of India');
});
