// The list the app reads to offer packs: one entry per file, with its size,
// SHA-256 (the app checks the download), the area it covers and where to get
// it (GitHub release first, Hugging Face as the copy).
//   node tools/manifest.mjs out regions/states.json <release tag> <github repo> [hf repo]
import { createHash } from 'node:crypto';
import { createReadStream, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function sha256(file) {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}

/** GitHub takes release files up to 2 GB; bigger ones are on Hugging Face only. */
export const GITHUB_MAX = 1990 * 1024 * 1024;

export async function manifest({ dir, states, tag, repo, hf, built = new Date().toISOString().slice(0, 10) }) {
  const bySlug = new Map(states.map((s) => [s.slug, s]));
  const packs = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.pmtiles')).sort()) {
    const slug = name.replace(/\.pmtiles$/, '');
    const state = bySlug.get(slug);
    const bytes = statSync(join(dir, name)).size;
    packs.push({
      id: slug,
      name: slug === 'india' ? 'All of India' : state?.name ?? slug,
      kind: 'vector',
      schema: 'openmaptiles',
      maxzoom: 14,
      bbox: slug === 'india' ? [68, 6, 97.5, 37.5] : state?.bbox ?? null,
      bytes,
      ...(state?.approximate ? { approximate: true } : {}),
      sha256: await sha256(join(dir, name)),
      urls: [
        ...(bytes <= GITHUB_MAX ? [`https://github.com/${repo}/releases/download/${tag}/${name}`] : []),
        ...(hf ? [`https://huggingface.co/datasets/${hf}/resolve/main/${tag}/${name}`] : []),
      ],
    });
  }
  return {
    built, tag,
    attribution: '© OpenStreetMap contributors (ODbL); OpenMapTiles schema; built with Planetiler',
    packs,
  };
}

if (process.argv[1]?.endsWith('manifest.mjs')) {
  const [dir, statesFile, tag, repo, hf] = process.argv.slice(2);
  const m = await manifest({ dir, states: JSON.parse(readFileSync(statesFile, 'utf8')), tag, repo, hf });
  writeFileSync(join(dir, 'manifest.json'), `${JSON.stringify(m, null, 2)}\n`);
  console.log(`manifest: ${m.packs.length} packs, ${(m.packs.reduce((t, p) => t + p.bytes, 0) / 1e9).toFixed(2)} GB`);
}
