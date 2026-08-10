"use strict";
const fs = require("fs");
const path = require("path");
const { PbfReader } = require("pbf");
const { VectorTile } = require("@mapbox/vector-tile");

function lon2tile(lon, zoom) {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
}
function lat2tile(lat, zoom) {
  return Math.floor(
    ((1 -
      Math.log(
        Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180),
      ) /
        Math.PI) /
      2) *
      Math.pow(2, zoom),
  );
}

(async () => {
  const metaRes = await fetch("https://tiles.openfreemap.org/planet");
  const meta = await metaRes.json();
  const tileTemplate = meta.tiles[0];

  const lat = 52.3759;
  const lon = 9.732;
  const zoom = 13;
  const centerTileX = lon2tile(lon, zoom);
  const centerTileY = lat2tile(lat, zoom);

  console.log("Center tile for Hanover (z=13):", centerTileX, centerTileY);

  const fetchPromises = [];
  const radius = 2; // 5x5 grid

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      const tx = centerTileX + dx;
      const ty = centerTileY + dy;
      const url = tileTemplate
        .replace("{z}", zoom)
        .replace("{x}", tx)
        .replace("{y}", ty);
      fetchPromises.push(
        fetch(url)
          .then(async (r) => {
            if (!r.ok) return null;
            const buf = await r.arrayBuffer();
            return {
              dx,
              dy,
              tile: new VectorTile(new PbfReader(Buffer.from(buf))),
            };
          })
          .catch(() => null),
      );
    }
  }

  const tileResults = (await Promise.all(fetchPromises)).filter(Boolean);
  console.log("Fetched OpenFreeMap vector tiles count:", tileResults.length);

  const svgWidth = 800;
  const svgHeight = 1000;
  const tileSizePx = 220;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2 - 40;

  const motorwayPaths = [];
  const primaryPaths = [];
  const secondaryPaths = [];
  const minorPaths = [];
  const waterPaths = [];

  for (const { dx, dy, tile } of tileResults) {
    const tileOriginX = centerX + dx * tileSizePx - tileSizePx / 2;
    const tileOriginY = centerY + dy * tileSizePx - tileSizePx / 2;

    const layers = tile.layers;

    if (layers.transportation) {
      const trans = layers.transportation;
      for (let i = 0; i < trans.length; i++) {
        const feature = trans.feature(i);
        const cls = feature.properties.class || "minor";
        const geom = feature.loadGeometry();
        const extent = feature.extent || 4096;

        for (const ring of geom) {
          if (ring.length < 2) continue;
          const pathPoints = ring.map((pt) => {
            const px = tileOriginX + (pt.x / extent) * tileSizePx;
            const py = tileOriginY + (pt.y / extent) * tileSizePx;
            return px.toFixed(1) + " " + py.toFixed(1);
          });
          const d = "M " + pathPoints.join(" L ");
          if (cls === "motorway" || cls === "trunk") motorwayPaths.push(d);
          else if (cls === "primary" || cls === "secondary") primaryPaths.push(d);
          else if (cls === "tertiary") secondaryPaths.push(d);
          else minorPaths.push(d);
        }
      }
    }

    if (layers.water) {
      const water = layers.water;
      for (let i = 0; i < water.length; i++) {
        const feature = water.feature(i);
        const geom = feature.loadGeometry();
        const extent = feature.extent || 4096;
        for (const ring of geom) {
          if (ring.length < 3) continue;
          const pathPoints = ring.map((pt) => {
            const px = tileOriginX + (pt.x / extent) * tileSizePx;
            const py = tileOriginY + (pt.y / extent) * tileSizePx;
            return px.toFixed(1) + " " + py.toFixed(1);
          });
          waterPaths.push("M " + pathPoints.join(" L ") + " Z");
        }
      }
    }
  }

  console.log(
    "Processed paths - Motorways:",
    motorwayPaths.length,
    "Primary:",
    primaryPaths.length,
    "Secondary:",
    secondaryPaths.length,
    "Minor:",
    minorPaths.length,
    "Water:",
    waterPaths.length,
  );

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${svgWidth}" height="${svgHeight}" fill="#000000" />

  <!-- Water -->
  <g fill="#0c192c" stroke="none">
    ${waterPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Minor Roads -->
  <g stroke="#262626" stroke-width="0.6" fill="none">
    ${minorPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Secondary Roads -->
  <g stroke="#737373" stroke-width="1.1" fill="none">
    ${secondaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Primary Roads -->
  <g stroke="#d4d4d4" stroke-width="1.8" fill="none">
    ${primaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Motorways -->
  <g stroke="#ffffff" stroke-width="2.5" fill="none">
    ${motorwayPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Bottom Typography Overlay -->
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0" />
      <stop offset="70%" stop-color="#000000" stop-opacity="0.95" />
    </linearGradient>
  </defs>
  <rect y="${svgHeight - 220}" width="${svgWidth}" height="220" fill="url(#fade)" />

  <text x="${svgWidth / 2}" y="${svgHeight - 110}" font-family="Arial, sans-serif" font-weight="900" font-size="44" letter-spacing="18" fill="#ffffff" text-anchor="middle">H A N O V E R</text>
  <line x1="${svgWidth / 2 - 60}" y1="${svgHeight - 95}" x2="${svgWidth / 2 + 60}" y2="${svgHeight - 95}" stroke="#ffffff" stroke-width="1.5" />
  <text x="${svgWidth / 2}" y="${svgHeight - 65}" font-family="Arial, sans-serif" font-weight="500" font-size="16" letter-spacing="10" fill="#ffffff" text-anchor="middle">GERMANY</text>
  <text x="${svgWidth / 2}" y="${svgHeight - 40}" font-family="monospace" font-size="12" letter-spacing="4" fill="#888888" text-anchor="middle">52.3759° N / 9.7320° E</text>

  <text x="30" y="${svgHeight - 18}" font-family="monospace" font-size="10" fill="#666666">© terraink.app</text>
  <text x="${svgWidth - 30}" y="${svgHeight - 18}" font-family="monospace" font-size="10" fill="#666666" text-anchor="end">© OpenStreetMap contributors</text>
</svg>`;

  fs.writeFileSync(path.join(__dirname, "openfreemap_hanover.svg"), svg, "utf-8");
  console.log("Saved OpenFreeMap vector SVG poster to:", path.join(__dirname, "openfreemap_hanover.svg"));
})();
