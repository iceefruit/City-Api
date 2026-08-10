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

  // Landscape mode matching photo (1000 x 750)
  const svgWidth = 1000;
  const svgHeight = 750;
  const tileSizePx = 250;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2 - 30;

  const motorwayPaths = [];
  const primaryPaths = [];
  const secondaryPaths = [];
  const minorPaths = [];
  const waterPaths = [];
  const parkPaths = [];
  const buildingPaths = [];

  for (const { dx, dy, tile } of tileResults) {
    const tileOriginX = centerX + dx * tileSizePx - tileSizePx / 2;
    const tileOriginY = centerY + dy * tileSizePx - tileSizePx / 2;

    const layers = tile.layers;

    // Parks / Landcover (Forests like Eilenriede)
    if (layers.park || layers.landcover || layers.landuse) {
      const parkLayer = layers.park || layers.landcover || layers.landuse;
      for (let i = 0; i < parkLayer.length; i++) {
        const feature = parkLayer.feature(i);
        const geom = feature.loadGeometry();
        const extent = feature.extent || 4096;
        for (const ring of geom) {
          if (ring.length < 3) continue;
          const pathPoints = ring.map((pt) => {
            const px = tileOriginX + (pt.x / extent) * tileSizePx;
            const py = tileOriginY + (pt.y / extent) * tileSizePx;
            return px.toFixed(1) + " " + py.toFixed(1);
          });
          parkPaths.push("M " + pathPoints.join(" L ") + " Z");
        }
      }
    }

    // Buildings
    if (layers.building) {
      const bld = layers.building;
      for (let i = 0; i < bld.length; i++) {
        const feature = bld.feature(i);
        const geom = feature.loadGeometry();
        const extent = feature.extent || 4096;
        for (const ring of geom) {
          if (ring.length < 3) continue;
          const pathPoints = ring.map((pt) => {
            const px = tileOriginX + (pt.x / extent) * tileSizePx;
            const py = tileOriginY + (pt.y / extent) * tileSizePx;
            return px.toFixed(1) + " " + py.toFixed(1);
          });
          buildingPaths.push("M " + pathPoints.join(" L ") + " Z");
        }
      }
    }

    // Transportation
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

    // Water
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

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
  <!-- Dark Pitch Background matching Hanover reference photo -->
  <rect width="${svgWidth}" height="${svgHeight}" fill="#08080a" />

  <!-- Landcover / Parks Polygons (e.g. Eilenriede forest) -->
  <g fill="#12141a" stroke="none" opacity="0.9">
    ${parkPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Buildings -->
  <g fill="#161822" stroke="none" opacity="0.6">
    ${buildingPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Water Features -->
  <g fill="#0c121e" stroke="none">
    ${waterPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Minor / Local Streets -->
  <g stroke="#262832" stroke-width="0.6" fill="none" opacity="0.85">
    ${minorPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Secondary Roads -->
  <g stroke="#6e7282" stroke-width="1.1" fill="none" opacity="0.95">
    ${secondaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Primary Highways -->
  <g stroke="#d4d6e0" stroke-width="1.8" fill="none">
    ${primaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Motorways / Major Freeways -->
  <g stroke="#ffffff" stroke-width="2.6" fill="none">
    ${motorwayPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Bottom Gradient Overlay for Text Clarity -->
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#08080a" stop-opacity="0" />
      <stop offset="60%" stop-color="#08080a" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#08080a" stop-opacity="0.98" />
    </linearGradient>
  </defs>
  <rect y="${svgHeight - 180}" width="${svgWidth}" height="180" fill="url(#fade)" />

  <!-- Exact Hanover Reference Typography -->
  <text x="${svgWidth / 2}" y="${svgHeight - 85}" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-weight="900" font-size="44" letter-spacing="18" fill="#ffffff" text-anchor="middle">H A N O V E R</text>
  <line x1="${svgWidth / 2 - 65}" y1="${svgHeight - 72}" x2="${svgWidth / 2 + 65}" y2="${svgHeight - 72}" stroke="#ffffff" stroke-width="1.5" opacity="0.8" />
  <text x="${svgWidth / 2}" y="${svgHeight - 46}" font-family="'Inter', 'Helvetica Neue', Arial, sans-serif" font-weight="500" font-size="16" letter-spacing="8" fill="#ffffff" text-anchor="middle">GERMANY</text>
  <text x="${svgWidth / 2}" y="${svgHeight - 26}" font-family="'Courier New', monospace" font-size="12" letter-spacing="3" fill="#a1a1aa" text-anchor="middle">52.3759° N / 9.7320° E</text>

  <text x="30" y="${svgHeight - 12}" font-family="'Courier New', monospace" font-size="10" fill="#52525b">© terraink.app</text>
  <text x="${svgWidth - 30}" y="${svgHeight - 12}" font-family="'Courier New', monospace" font-size="10" fill="#52525b" text-anchor="end">© OpenStreetMap contributors</text>
</svg>`;

  fs.writeFileSync(path.join(__dirname, "openfreemap_hanover.svg"), svg, "utf-8");
  console.log("Saved updated landscape Hanover vector SVG poster to:", path.join(__dirname, "openfreemap_hanover.svg"));
})();
