# TrailBlaze map packs

Offline maps of India for the TrailBlaze app (and anyone else): one file for all of India and one per state and union territory, rebuilt every month from OpenStreetMap.

- **Format:** [PMTiles](https://github.com/protomaps/PMTiles) vector tiles, [OpenMapTiles](https://openmaptiles.org/schema/) schema, zoom 0–14, built with [Planetiler](https://github.com/onthegomap/planetiler) from [Geofabrik](https://download.geofabrik.de/asia/india.html)'s India extract. Any OpenMapTiles style draws them (TrailBlaze uses a Liberty-based style).
- **Where:** each month's files are a release here (`packs-YYYY-MM`), and copied to Hugging Face (`trailblaze-open/trailblaze-map-packs`). [`manifest.json`](manifest.json) lists the latest: every pack's area, size, SHA-256 and both download links.
- **States:** cut along their OpenStreetMap borders (`boundary=administrative`, `admin_level=4`, `ISO3166-2` starting `IN-`).

## Licence and credit

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Maps shown from these packs must credit OpenStreetMap. Tools in `tools/`: MIT.

## Building

See [.github/workflows/monthly.yml](.github/workflows/monthly.yml): Java 25, Planetiler, `pmtiles`, `osmium-tool`, about 20 GB of disk and an hour or two.
