"use strict";
const crypto = require("node:crypto");
const Pbf = require("pbf").default || require("pbf");
const { VectorTile } = require("@mapbox/vector-tile");

const VERSION = "5.0.0";
const USER_AGENT = "City-Api/5.0 (+https://github.com/iceefruit/City-Api)";

class ApiError extends Error {
  constructor(code, message, status = 400, retryable = false) {
    super(message);
    Object.assign(this, { code, status, retryable });
  }
}

const PRESETS = {
  themes: {
    midnight: {
      name: "Midnight Obsidian",
      background: "#08080a",
      text: "#FFFFFF",
      subtext: "#A1A1AA",
      accent: "#FFFFFF",
      motorway: "#FFFFFF",
      primary: "#D4D6E0",
      secondary: "#6E7282",
      minor: "#262832",
      park: "#12141a",
      building: "#161822",
      water: "#0C121E",
      border: "#262626",
    },
    obsidian: {
      name: "Obsidian Charcoal",
      background: "#08080a",
      text: "#FFFFFF",
      subtext: "#A1A1AA",
      accent: "#FFFFFF",
      motorway: "#FFFFFF",
      primary: "#D4D6E0",
      secondary: "#6E7282",
      minor: "#262832",
      park: "#12141a",
      building: "#161822",
      water: "#0C121E",
      border: "#262626",
    },
    "minimal-dark": {
      name: "Minimal Dark",
      background: "#000000",
      text: "#FFFFFF",
      subtext: "#888888",
      accent: "#FFFFFF",
      motorway: "#FFFFFF",
      primary: "#D4D4D4",
      secondary: "#737373",
      minor: "#262626",
      park: "#111115",
      building: "#16161a",
      water: "#0C192C",
      border: "#333333",
    },
    "warm-vintage": {
      name: "Warm Vintage",
      background: "#FDFBF7",
      text: "#18181B",
      subtext: "#71717A",
      accent: "#C2410C",
      motorway: "#18181B",
      primary: "#3F3F46",
      secondary: "#A1A1AA",
      minor: "#E4E4E7",
      park: "#F4EFE6",
      building: "#EFE8DC",
      water: "#BAE6FD",
      border: "#D4D4D8",
    },
    blueprint: {
      name: "Architect Blueprint",
      background: "#031B33",
      text: "#FFFFFF",
      subtext: "#7DD3FC",
      accent: "#38BDF8",
      motorway: "#FFFFFF",
      primary: "#7DD3FC",
      secondary: "#0284C7",
      minor: "#075985",
      park: "#042546",
      building: "#06325C",
      water: "#0C4A6E",
      border: "#0284C7",
    },
    copper: {
      name: "Industrial Copper",
      background: "#0F0D0C",
      text: "#FAFAF9",
      subtext: "#A8A29E",
      accent: "#F97316",
      motorway: "#F97316",
      primary: "#D97706",
      secondary: "#78350F",
      minor: "#292524",
      park: "#171412",
      building: "#211D1A",
      water: "#1C1917",
      border: "#44403C",
    },
    emerald: {
      name: "Deep Emerald",
      background: "#022C22",
      text: "#ECFDF5",
      subtext: "#6EE7B7",
      accent: "#10B981",
      motorway: "#34D399",
      primary: "#10B981",
      secondary: "#047857",
      minor: "#064E3B",
      park: "#033A2D",
      building: "#044738",
      water: "#022C22",
      border: "#047857",
    },
    cyberpunk: {
      name: "Cyberpunk Neon",
      background: "#05050A",
      text: "#FACC15",
      subtext: "#38BDF8",
      accent: "#EC4899",
      motorway: "#EC4899",
      primary: "#06B6D4",
      secondary: "#8B5CF6",
      minor: "#1E1B4B",
      park: "#0B0B14",
      building: "#121220",
      water: "#0F172A",
      border: "#EC4899",
    },
    "terracotta-sun": {
      name: "Terracotta Sun",
      background: "#FDF6EE",
      text: "#27272A",
      subtext: "#71717A",
      accent: "#EA580C",
      motorway: "#7C2D12",
      primary: "#C2410C",
      secondary: "#F97316",
      minor: "#FED7AA",
      park: "#F8EBDC",
      building: "#F4E0CC",
      water: "#E0F2FE",
      border: "#FDBA74",
    },
  },
  layouts: [
    { id: "full", name: "Full Bleed Canvas", description: "Edge-to-edge vector street map poster with wide typography" },
    { id: "minimal", name: "Minimal Clean", description: "Clean borderless vector graphic with overlaid typography" },
  ],
  orientations: ["landscape", "portrait"],
};

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(status === 204 ? "" : JSON.stringify(body));
}

function fail(res, error, id) {
  const known = error instanceof ApiError;
  const e = known
    ? error
    : new ApiError("INTERNAL_ERROR", "An unexpected error occurred.", 500, true);
  if (!known) console.error("[" + id + "]", error);
  json(res, e.status, {
    ok: false,
    requestId: id,
    error: { code: e.code, message: e.message, retryable: e.retryable },
  });
}

function safeEqual(a, b) {
  a = Buffer.from(String(a || ""));
  b = Buffer.from(String(b || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function authorize(req, input = {}) {
  const expected = process.env.API_KEY;
  if (!expected) {
    return;
  }
  const bearer = /^Bearer\s+(.+)$/i.exec(
    String(req.headers.authorization || ""),
  )?.[1];
  const token = bearer || req.headers["x-api-key"] || input.api_key || input.apiKey || input.key;
  if (!safeEqual(token, expected)) {
    throw new ApiError("UNAUTHORIZED", "Provide a valid API key.", 401);
  }
}

function formatCoordinates(lat, lon) {
  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (isNaN(latNum) || isNaN(lonNum)) return "";

  const latDir = latNum >= 0 ? "N" : "S";
  const lonDir = lonNum >= 0 ? "E" : "W";

  const absLat = Math.abs(latNum);
  const absLon = Math.abs(lonNum);

  return `${absLat.toFixed(4)}° ${latDir} / ${absLon.toFixed(4)}° ${lonDir}`;
}

async function geocodeLocation(query) {
  const q = String(query || "").trim();
  if (!q) {
    throw new ApiError("INVALID_QUERY", "Provide a location query (e.g. 'Hanover, Germany').");
  }

  const endpoint = new URL("https://nominatim.openstreetmap.org/search");
  endpoint.searchParams.set("format", "json");
  endpoint.searchParams.set("addressdetails", "1");
  endpoint.searchParams.set("limit", "1");
  endpoint.searchParams.set("q", q);

  let res;
  try {
    res = await fetch(endpoint.toString(), {
      headers: { "User-Agent": USER_AGENT },
    });
  } catch (err) {
    throw new ApiError(
      "GEOCODE_FAILED",
      "Failed to communicate with geocoding service: " + err.message,
      502,
      true,
    );
  }

  if (!res.ok) {
    throw new ApiError("GEOCODE_ERROR", "Geocoding service returned status " + res.status, 502, true);
  }

  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new ApiError("NOT_FOUND", "No matching location found for '" + q + "'.", 444);
  }

  const loc = data[0];
  const addr = loc.address || {};
  const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || loc.name;
  const country = addr.country || "";
  const state = addr.state || addr.region || "";

  const lat = parseFloat(loc.lat);
  const lon = parseFloat(loc.lon);

  const bb = loc.boundingbox ? loc.boundingbox.map(Number) : [lat - 0.05, lat + 0.05, lon - 0.05, lon + 0.05];

  return {
    id: String(loc.place_id || ""),
    name: loc.name || city,
    city,
    state,
    country,
    latitude: lat,
    longitude: lon,
    boundingBox: [bb[0], bb[2], bb[1], bb[3]],
    displayLabel: loc.display_name || "",
    formattedCoordinates: formatCoordinates(lat, lon),
  };
}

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

let cachedTileUrlTemplate = null;

async function getOpenFreeMapTileTemplate() {
  if (cachedTileUrlTemplate) return cachedTileUrlTemplate;
  try {
    const res = await fetch("https://tiles.openfreemap.org/planet", {
      headers: { "User-Agent": USER_AGENT },
    });
    if (res.ok) {
      const meta = await res.json();
      if (Array.isArray(meta.tiles) && meta.tiles[0]) {
        cachedTileUrlTemplate = meta.tiles[0];
        return cachedTileUrlTemplate;
      }
    }
  } catch {}
  return "https://tiles.openfreemap.org/planet/20260802_080001_pt/{z}/{x}/{y}.pbf";
}

async function fetchOpenFreeMapVectorTiles(lat, lon, zoom = 13) {
  const tileTemplate = await getOpenFreeMapTileTemplate();
  const centerTileX = lon2tile(lon, zoom);
  const centerTileY = lat2tile(lat, zoom);

  const radius = 2; // 5x5 tile grid
  const fetchPromises = [];

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      const tx = centerTileX + dx;
      const ty = centerTileY + dy;
      const url = tileTemplate
        .replace("{z}", zoom)
        .replace("{x}", tx)
        .replace("{y}", ty);

      fetchPromises.push(
        fetch(url, { headers: { "User-Agent": USER_AGENT } })
          .then(async (r) => {
            if (!r.ok) return null;
            const buf = await r.arrayBuffer();
            return {
              dx,
              dy,
              tile: new VectorTile(new Pbf(Buffer.from(buf))),
            };
          })
          .catch(() => null),
      );
    }
  }

  const results = await Promise.all(fetchPromises);
  return results.filter(Boolean);
}

async function renderVectorSvgPoster(options) {
  const {
    title = "HANOVER",
    subtitle = "GERMANY",
    coordinates = "52.3759° N / 9.7320° E",
    themeKey = "obsidian",
    orientation = "landscape",
    lat = 52.3759,
    lon = 9.732,
    zoom = 13,
  } = options;

  const theme = PRESETS.themes[themeKey] || PRESETS.themes.obsidian;

  const isLandscape = orientation === "landscape";
  const width = isLandscape ? 1000 : 800;
  const height = isLandscape ? 750 : 1000;
  const tileSizePx = isLandscape ? 250 : 220;
  const centerX = width / 2;
  const centerY = height / 2 - (isLandscape ? 30 : 40);

  const tiles = await fetchOpenFreeMapVectorTiles(lat, lon, zoom);

  const motorwayPaths = [];
  const primaryPaths = [];
  const secondaryPaths = [];
  const minorPaths = [];
  const waterPaths = [];
  const parkPaths = [];
  const buildingPaths = [];

  for (const { dx, dy, tile } of tiles) {
    const tileOriginX = centerX + dx * tileSizePx - tileSizePx / 2;
    const tileOriginY = centerY + dy * tileSizePx - tileSizePx / 2;

    const layers = tile.layers;

    // Parks & Landcover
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

  const formattedTitle = title.split("").join(" ");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 900; letter-spacing: 0.4em; text-transform: uppercase; fill: ${theme.text}; }
    .subtitle { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 500; letter-spacing: 0.35em; text-transform: uppercase; fill: ${theme.accent}; }
    .coords { font-family: 'Courier New', monospace; font-weight: 400; letter-spacing: 0.25em; fill: ${theme.subtext}; }
    .credit { font-family: 'Courier New', monospace; font-size: 10px; fill: ${theme.subtext}; opacity: 0.5; }
  </style>

  <!-- Dark Pitch Background -->
  <rect width="${width}" height="${height}" fill="${theme.background}" />

  <!-- Landcover / Parks Polygons -->
  <g id="parks" fill="${theme.park}" stroke="none" opacity="0.9">
    ${parkPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Building Footprints -->
  <g id="buildings" fill="${theme.building}" stroke="none" opacity="0.6">
    ${buildingPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Water Features -->
  <g id="water-features" fill="${theme.water}" stroke="none">
    ${waterPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Minor Streets -->
  <g id="minor-streets" stroke="${theme.minor}" stroke-width="0.6" fill="none" opacity="0.85">
    ${minorPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Secondary Roads -->
  <g id="secondary-roads" stroke="${theme.secondary}" stroke-width="1.1" fill="none" opacity="0.95">
    ${secondaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Primary Highways -->
  <g id="primary-highways" stroke="${theme.primary}" stroke-width="1.8" fill="none">
    ${primaryPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Motorways -->
  <g id="motorways" stroke="${theme.motorway}" stroke-width="2.6" fill="none">
    ${motorwayPaths.map((d) => '<path d="' + d + '" />').join("\n")}
  </g>

  <!-- Bottom Gradient Overlay -->
  <defs>
    <linearGradient id="fadeOverlay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.background}" stop-opacity="0" />
      <stop offset="60%" stop-color="${theme.background}" stop-opacity="0.85" />
      <stop offset="100%" stop-color="${theme.background}" stop-opacity="0.98" />
    </linearGradient>
  </defs>
  <rect y="${height - 180}" width="${width}" height="180" fill="url(#fadeOverlay)" />

  <!-- Exact Terraink Typography -->
  <g id="typography">
    <text x="${width / 2}" y="${height - 85}" class="title" font-size="44" text-anchor="middle">${escapeXml(formattedTitle)}</text>
    
    <!-- Accent Line under Title -->
    <line x1="${width / 2 - 65}" y1="${height - 72}" x2="${width / 2 + 65}" y2="${height - 72}" stroke="${theme.accent}" stroke-width="1.5" opacity="0.8" />

    <text x="${width / 2}" y="${height - 46}" class="subtitle" font-size="16" text-anchor="middle">${escapeXml(subtitle)}</text>
    <text x="${width / 2}" y="${height - 26}" class="coords" font-size="12" text-anchor="middle">${escapeXml(coordinates)}</text>

    <!-- Footer Credits -->
    <text x="30" y="${height - 12}" class="credit" text-anchor="start">© terraink.app</text>
    <text x="${width - 30}" y="${height - 12}" class="credit" text-anchor="end">© OpenStreetMap contributors</text>
  </g>
</svg>`;

  return svg;
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseQueryParams(req) {
  const url = new URL(req.url, "https://api.local");
  const params = {};
  for (const [key, value] of url.searchParams.entries()) {
    params[key] = value;
  }
  return { path: url.pathname, params };
}

async function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (req.body && typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }

  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

async function handleGeocode(req, res, input) {
  const query = input.query || input.q || input.location;
  const result = await geocodeLocation(query);
  json(res, 200, {
    ok: true,
    data: result,
  });
}

function handlePresets(req, res) {
  json(res, 200, {
    ok: true,
    data: PRESETS,
  });
}

async function handlePosterRender(req, res, input) {
  let locationData = null;
  const query = input.location || input.query || input.q;

  if (query) {
    try {
      locationData = await geocodeLocation(query);
    } catch (err) {
      if (err.status === 444) {
        throw err;
      }
    }
  }

  const lat = locationData ? locationData.latitude : parseFloat(input.latitude || 52.3759);
  const lon = locationData ? locationData.longitude : parseFloat(input.longitude || 9.732);
  const zoom = input.zoom ? parseInt(input.zoom, 10) : 13;

  const userTitle = input.title;
  const fallbackTitle = locationData ? locationData.city || locationData.name : "HANOVER";
  const rawTitle = userTitle || fallbackTitle;
  const rawSubtitle = input.subtitle || (locationData ? locationData.country || locationData.state : "GERMANY");

  const title = String(rawTitle).toUpperCase();
  const subtitle = String(rawSubtitle).toUpperCase();
  const coordinates = input.coordinates || (locationData ? locationData.formattedCoordinates : formatCoordinates(lat, lon));
  const themeKey = input.theme || input.style || "obsidian";
  const orientation = input.orientation || "landscape";
  const format = String(input.format || "svg").toLowerCase();

  const svg = await renderVectorSvgPoster({
    title,
    subtitle,
    coordinates,
    themeKey,
    orientation,
    lat,
    lon,
    zoom,
  });

  if (format === "json") {
    json(res, 200, {
      ok: true,
      data: {
        title,
        subtitle,
        coordinates,
        theme: themeKey,
        orientation,
        svg,
      },
    });
  } else {
    res.statusCode = 200;
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.end(svg);
  }
}

async function handlePosterSpec(req, res, input) {
  let locationData = null;
  const query = input.location || input.query || input.q;

  if (query) {
    locationData = await geocodeLocation(query);
  }

  const lat = locationData ? locationData.latitude : parseFloat(input.latitude || 52.3759);
  const lon = locationData ? locationData.longitude : parseFloat(input.longitude || 9.732);
  const themeKey = input.theme || input.style || "obsidian";

  json(res, 200, {
    ok: true,
    data: {
      center: [lon, lat],
      theme: themeKey,
      title: input.title || (locationData ? locationData.city : "HANOVER"),
      subtitle: input.subtitle || (locationData ? locationData.country : "GERMANY"),
      coordinates: locationData ? locationData.formattedCoordinates : formatCoordinates(lat, lon),
    },
  });
}

async function handler(req, res) {
  const reqId = crypto.randomUUID().slice(0, 8);

  const origin = process.env.CORS_ORIGIN || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  try {
    const { path, params } = parseQueryParams(req);
    const body = req.method === "POST" ? await parseBody(req) : {};
    const input = { ...params, ...body };

    const routePath = path.replace(/^\/api\/v1\/?/, "").replace(/^\/api\/?/, "");

    // Public endpoints
    if (routePath === "" || routePath === "health") {
      return json(res, 200, {
        ok: true,
        service: "City API",
        version: VERSION,
        status: "healthy",
        endpoints: [
          "GET/POST /api/v1/geocode",
          "GET /api/v1/presets",
          "GET/POST /api/v1/poster/render",
          "GET/POST /api/v1/poster/spec",
        ],
      });
    }

    if (routePath === "presets" || routePath === "v1/presets") {
      return handlePresets(req, res);
    }

    // Authenticated endpoints
    authorize(req, input);

    if (routePath === "geocode" || routePath === "v1/geocode") {
      return await handleGeocode(req, res, input);
    }
    if (routePath === "poster/render" || routePath === "v1/poster/render" || routePath === "poster" || routePath === "v1/poster") {
      return await handlePosterRender(req, res, input);
    }
    if (routePath === "poster/spec" || routePath === "v1/poster/spec") {
      return await handlePosterSpec(req, res, input);
    }

    throw new ApiError("NOT_FOUND", "Endpoint not found.", 404);
  } catch (err) {
    fail(res, err, reqId);
  }
}

module.exports = handler;
module.exports._test = {
  ApiError,
  PRESETS,
  formatCoordinates,
  geocodeLocation,
  renderVectorSvgPoster,
  escapeXml,
  authorize,
};
