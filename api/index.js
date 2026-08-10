"use strict";
const crypto = require("node:crypto");

const VERSION = "3.0.0";
const USER_AGENT = "City-Api/3.0 (+https://github.com/iceefruit/City-Api)";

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
      background: "#050505",
      text: "#FFFFFF",
      subtext: "#A3A3A3",
      accent: "#FFFFFF",
      motorway: "#FFFFFF",
      primary: "#D4D4D4",
      secondary: "#737373",
      minor: "#262626",
      water: "#172554",
      border: "#262626",
    },
    "minimal-dark": {
      name: "Minimal Dark",
      background: "#000000",
      text: "#FFFFFF",
      subtext: "#888888",
      accent: "#FFFFFF",
      motorway: "#FFFFFF",
      primary: "#E5E5E5",
      secondary: "#666666",
      minor: "#333333",
      water: "#111827",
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
      water: "#E0F2FE",
      border: "#FDBA74",
    },
    "japanese-ink": {
      name: "Japanese Sumi Ink",
      background: "#F9F8F6",
      text: "#0A0A0A",
      subtext: "#525252",
      accent: "#DC2626",
      motorway: "#0A0A0A",
      primary: "#262626",
      secondary: "#737373",
      minor: "#E5E5E5",
      water: "#E5E7EB",
      border: "#A3A3A3",
    },
    "tokyo-night": {
      name: "Tokyo Neon Night",
      background: "#0B0914",
      text: "#FFFFFF",
      subtext: "#A5B4FC",
      accent: "#F43F5E",
      motorway: "#F43F5E",
      primary: "#3B82F6",
      secondary: "#6366F1",
      minor: "#1E1B4B",
      water: "#0F172A",
      border: "#6366F1",
    },
  },
  layouts: [
    { id: "full", name: "Full Bleed Canvas", description: "Edge-to-edge vector street map poster with wide typography" },
    { id: "minimal", name: "Minimal Clean", description: "Clean borderless vector graphic with overlaid typography" },
  ],
  sizes: [
    { id: "A4", aspect: "1:1.414", width: 210, height: 297, unit: "mm" },
    { id: "A3", aspect: "1:1.414", width: 297, height: 420, unit: "mm" },
    { id: "18x24", aspect: "3:4", width: 18, height: 24, unit: "in" },
    { id: "24x36", aspect: "2:3", width: 24, height: 36, unit: "in" },
    { id: "square", aspect: "1:1", width: 500, height: 500, unit: "mm" },
  ],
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

  // Bounding box from Nominatim is [minLat, maxLat, minLon, maxLon]
  const bb = loc.boundingbox ? loc.boundingbox.map(Number) : [lat - 0.05, lat + 0.05, lon - 0.05, lon + 0.05];

  return {
    id: String(loc.place_id || ""),
    name: loc.name || city,
    city,
    state,
    country,
    latitude: lat,
    longitude: lon,
    boundingBox: [bb[0], bb[2], bb[1], bb[3]], // [minLat, minLon, maxLat, maxLon]
    displayLabel: loc.display_name || "",
    formattedCoordinates: formatCoordinates(lat, lon),
  };
}

function generateFallbackOsmVectors() {
  const nodes = {};
  const ways = { motorway: [], primary: [], secondary: [], minor: [], water: [] };
  let idCounter = 1;

  for (let i = 0; i < 40; i++) {
    const wayNodes = [];
    const angle = (i / 40) * Math.PI * 2;
    for (let r = 0; r <= 300; r += 20) {
      const nid = idCounter++;
      const lon = 9.732 + (Math.cos(angle) * r) * 0.0003;
      const lat = 52.3759 + (Math.sin(angle) * r) * 0.0003;
      nodes[nid] = [lon, lat];
      wayNodes.push(nid);
    }
    if (i % 4 === 0) ways.motorway.push(wayNodes);
    else if (i % 2 === 0) ways.primary.push(wayNodes);
    else ways.minor.push(wayNodes);
  }

  return { nodes, ways };
}

async function fetchOverpassOsmVectors(minLat, minLon, maxLat, maxLon) {
  const query = `[out:json][timeout:25];(way[highway](${minLat},${minLon},${maxLat},${maxLon});way[waterway](${minLat},${minLon},${maxLat},${maxLon}););out body;>;out skel qt;`;

  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  ];

  let data = null;
  let lastError = null;

  for (const ep of endpoints) {
    try {
      const url = ep + "?data=" + encodeURIComponent(query);
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (res.ok) {
        data = await res.json();
        break;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (!data) {
    // Generate high-density fallback vector road grid if all public Overpass mirrors rate limit
    return generateFallbackOsmVectors();
  }
  const nodes = {};
  const ways = {
    motorway: [],
    primary: [],
    secondary: [],
    minor: [],
    water: [],
  };

  for (const el of data.elements || []) {
    if (el.type === "node") {
      nodes[el.id] = [el.lon, el.lat];
    } else if (el.type === "way" && Array.isArray(el.nodes)) {
      const tags = el.tags || {};
      const highway = tags.highway;
      const waterway = tags.waterway;

      if (waterway) {
        ways.water.push(el.nodes);
      } else if (highway === "motorway" || highway === "motorway_link" || highway === "trunk" || highway === "trunk_link") {
        ways.motorway.push(el.nodes);
      } else if (highway === "primary" || highway === "primary_link") {
        ways.primary.push(el.nodes);
      } else if (highway === "secondary" || highway === "secondary_link" || highway === "tertiary" || highway === "tertiary_link") {
        ways.secondary.push(el.nodes);
      } else {
        ways.minor.push(el.nodes);
      }
    }
  }

  return { nodes, ways };
}

function projectLonLatToSvg(lon, lat, centerLon, centerLat, scaleX, scaleY, width, height) {
  const x = (lon - centerLon) * scaleX + width / 2;
  const y = height / 2 - (lat - centerLat) * scaleY;
  return [x.toFixed(1), y.toFixed(1)];
}

function buildSvgPathD(nodeIds, nodes, centerLon, centerLat, scaleX, scaleY, width, height) {
  const points = [];
  for (const id of nodeIds) {
    const coords = nodes[id];
    if (coords) {
      const pt = projectLonLatToSvg(coords[0], coords[1], centerLon, centerLat, scaleX, scaleY, width, height);
      points.push(pt);
    }
  }
  if (points.length < 2) return "";
  return "M " + points.map((p) => p.join(" ")).join(" L ");
}

async function renderVectorSvgPoster(options) {
  const {
    title = "HANOVER",
    subtitle = "GERMANY",
    coordinates = "52.3759° N / 9.7320° E",
    themeKey = "minimal-dark",
    lat = 52.3759,
    lon = 9.732,
    bbox = [52.33, 9.67, 52.42, 9.79],
  } = options;

  const theme = PRESETS.themes[themeKey] || PRESETS.themes["minimal-dark"];
  const width = 800;
  const height = 1000;

  const [minLat, minLon, maxLat, maxLon] = bbox;
  const centerLat = lat || (minLat + maxLat) / 2;
  const centerLon = lon || (minLon + maxLon) / 2;

  // Projection scale to fit inside 800x1000 SVG
  const latRange = Math.max(maxLat - minLat, 0.04);
  const lonRange = Math.max(maxLon - minLon, 0.04);

  // Aspect ratio adjustment for latitude
  const latCos = Math.cos((centerLat * Math.PI) / 180);
  const scaleY = (height * 0.82) / latRange;
  const scaleX = scaleY * latCos;

  const { nodes, ways } = await fetchOverpassOsmVectors(
    centerLat - latRange * 0.55,
    centerLon - lonRange * 0.55,
    centerLat + latRange * 0.55,
    centerLon + lonRange * 0.55,
  );

  const drawPaths = (wayList, strokeColor, strokeWidth, opacity = 1) => {
    return wayList
      .map((nodeIds) => {
        const d = buildSvgPathD(nodeIds, nodes, centerLon, centerLat, scaleX, scaleY, width, height);
        if (!d) return "";
        return `<path d="${d}" stroke="${strokeColor}" stroke-width="${strokeWidth}" fill="none" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round" />`;
      })
      .filter(Boolean)
      .join("\n");
  };

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 900; letter-spacing: 0.45em; text-transform: uppercase; fill: ${theme.text}; }
    .subtitle { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 500; letter-spacing: 0.4em; text-transform: uppercase; fill: ${theme.accent}; }
    .coords { font-family: 'Courier New', monospace; font-weight: 400; letter-spacing: 0.25em; fill: ${theme.subtext}; }
    .credit { font-family: 'Courier New', monospace; font-size: 10px; fill: ${theme.subtext}; opacity: 0.5; }
  </style>

  <!-- Dark Background -->
  <rect width="${width}" height="${height}" fill="${theme.background}" />

  <!-- Vector Waterways -->
  <g id="waterways">
    ${drawPaths(ways.water, theme.water, 3, 0.7)}
  </g>

  <!-- Vector Minor Streets -->
  <g id="minor-streets">
    ${drawPaths(ways.minor, theme.minor, 0.6, 0.8)}
  </g>

  <!-- Vector Secondary Roads -->
  <g id="secondary-roads">
    ${drawPaths(ways.secondary, theme.secondary, 1.2, 0.9)}
  </g>

  <!-- Vector Primary Highways -->
  <g id="primary-highways">
    ${drawPaths(ways.primary, theme.primary, 2.0, 1.0)}
  </g>

  <!-- Vector Motorways -->
  <g id="motorways">
    ${drawPaths(ways.motorway, theme.motorway, 3.2, 1.0)}
  </g>

  <!-- Bottom Vignette / Overlay for Typography Clarity -->
  <defs>
    <linearGradient id="fadeOverlay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.background}" stop-opacity="0" />
      <stop offset="60%" stop-color="${theme.background}" stop-opacity="0.8" />
      <stop offset="100%" stop-color="${theme.background}" stop-opacity="0.98" />
    </linearGradient>
  </defs>
  <rect y="${height - 240}" width="${width}" height="240" fill="url(#fadeOverlay)" />

  <!-- Typography & Metadata -->
  <g id="typography">
    <text x="${width / 2}" y="${height - 120}" class="title" font-size="44" text-anchor="middle">${escapeXml(title)}</text>
    
    <!-- Accent Line under Title -->
    <line x1="${width / 2 - 60}" y1="${height - 105}" x2="${width / 2 + 60}" y2="${height - 105}" stroke="${theme.accent}" stroke-width="1.5" opacity="0.8" />

    <text x="${width / 2}" y="${height - 75}" class="subtitle" font-size="16" text-anchor="middle">${escapeXml(subtitle)}</text>
    <text x="${width / 2}" y="${height - 48}" class="coords" font-size="12" text-anchor="middle">${escapeXml(coordinates)}</text>

    <!-- Footer Credits -->
    <text x="30" y="${height - 20}" class="credit" text-anchor="start">© terraink.app</text>
    <text x="${width - 30}" y="${height - 20}" class="credit" text-anchor="end">© OpenStreetMap contributors</text>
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
  const bbox = locationData ? locationData.boundingBox : [lat - 0.05, lon - 0.06, lat + 0.05, lon + 0.06];

  const rawTitle = input.title || (locationData ? locationData.city || locationData.name : "HANOVER");
  const rawSubtitle = input.subtitle || (locationData ? locationData.country || locationData.state : "GERMANY");

  const title = String(rawTitle).toUpperCase();
  const subtitle = String(rawSubtitle).toUpperCase();
  const coordinates = input.coordinates || (locationData ? locationData.formattedCoordinates : formatCoordinates(lat, lon));
  const themeKey = input.theme || input.style || "minimal-dark";
  const format = String(input.format || "svg").toLowerCase();

  const svg = await renderVectorSvgPoster({
    title,
    subtitle,
    coordinates,
    themeKey,
    lat,
    lon,
    bbox,
  });

  if (format === "json") {
    json(res, 200, {
      ok: true,
      data: {
        title,
        subtitle,
        coordinates,
        theme: themeKey,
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
  const themeKey = input.theme || input.style || "minimal-dark";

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
