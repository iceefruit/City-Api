"use strict";
const crypto = require("node:crypto");

const VERSION = "2.0.0";
const USER_AGENT = "City-Api/2.0 (+https://github.com/iceefruit/City-Api)";

class ApiError extends Error {
  constructor(code, message, status = 400, retryable = false) {
    super(message);
    Object.assign(this, { code, status, retryable });
  }
}

const PRESETS = {
  themes: {
    midnight: {
      name: "Midnight Gold",
      isDark: true,
      background: "#0F172A",
      text: "#F8FAFC",
      subtext: "#94A3B8",
      accent: "#F59E0B",
      roadMajor: "#38BDF8",
      roadMinor: "#1E293B",
      border: "#334155",
      grid: "rgba(245, 158, 11, 0.15)",
      tileStyle: "dark",
      filterCss: "brightness(0.9) contrast(1.2) sepia(0.3) hue-rotate(180deg)",
    },
    "warm-vintage": {
      name: "Warm Vintage",
      isDark: false,
      background: "#FDFBF7",
      text: "#18181B",
      subtext: "#71717A",
      accent: "#C2410C",
      roadMajor: "#27272A",
      roadMinor: "#E4E4E7",
      border: "#D4D4D8",
      grid: "rgba(194, 65, 12, 0.15)",
      tileStyle: "light",
      filterCss: "sepia(0.4) contrast(1.1) brightness(0.98)",
    },
    blueprint: {
      name: "Architect Blueprint",
      isDark: true,
      background: "#0C4A6E",
      text: "#FFFFFF",
      subtext: "#BAE6FD",
      accent: "#38BDF8",
      roadMajor: "#E0F2FE",
      roadMinor: "#0369A1",
      border: "#0284C7",
      grid: "rgba(56, 189, 248, 0.2)",
      tileStyle: "dark",
      filterCss: "invert(100%) hue-rotate(190deg) saturate(3) brightness(0.8)",
    },
    "minimal-dark": {
      name: "Minimal Dark",
      isDark: true,
      background: "#121212",
      text: "#FFFFFF",
      subtext: "#A1A1AA",
      accent: "#10B981",
      roadMajor: "#3F3F46",
      roadMinor: "#27272A",
      border: "#27272A",
      grid: "rgba(255, 255, 255, 0.1)",
      tileStyle: "dark",
      filterCss: "brightness(0.85) contrast(1.3) grayscale(0.8)",
    },
    pastel: {
      name: "Soft Pastel",
      isDark: false,
      background: "#F5F5F4",
      text: "#334155",
      subtext: "#64748B",
      accent: "#F43F5E",
      roadMajor: "#818CF8",
      roadMinor: "#E2E8F0",
      border: "#CBD5E1",
      grid: "rgba(244, 63, 94, 0.15)",
      tileStyle: "light",
      filterCss: "saturate(0.8) brightness(1.02) hue-rotate(330deg)",
    },
    copper: {
      name: "Industrial Copper",
      isDark: true,
      background: "#1C1917",
      text: "#FAFAF9",
      subtext: "#A8A29E",
      accent: "#D97706",
      roadMajor: "#78350F",
      roadMinor: "#292524",
      border: "#44403C",
      grid: "rgba(217, 119, 6, 0.2)",
      tileStyle: "dark",
      filterCss: "sepia(0.6) hue-rotate(330deg) brightness(0.9)",
    },
    monochrome: {
      name: "Stark Monochrome",
      isDark: false,
      background: "#FFFFFF",
      text: "#000000",
      subtext: "#52525B",
      accent: "#000000",
      roadMajor: "#18181B",
      roadMinor: "#E4E4E7",
      border: "#18181B",
      grid: "rgba(0, 0, 0, 0.1)",
      tileStyle: "light",
      filterCss: "grayscale(100%) contrast(1.3)",
    },
    emerald: {
      name: "Deep Emerald",
      isDark: true,
      background: "#064E3B",
      text: "#ECFDF5",
      subtext: "#A7F3D0",
      accent: "#10B981",
      roadMajor: "#34D399",
      roadMinor: "#065F46",
      border: "#047857",
      grid: "rgba(16, 185, 129, 0.2)",
      tileStyle: "dark",
      filterCss: "hue-rotate(90deg) saturate(1.5) brightness(0.8)",
    },
    cyberpunk: {
      name: "Cyberpunk Neon",
      isDark: true,
      background: "#09090B",
      text: "#FACC15",
      subtext: "#38BDF8",
      accent: "#EC4899",
      roadMajor: "#06B6D4",
      roadMinor: "#27272A",
      border: "#EC4899",
      grid: "rgba(236, 72, 153, 0.25)",
      tileStyle: "dark",
      filterCss: "invert(100%) hue-rotate(280deg) saturate(3)",
    },
    "nordic-frost": {
      name: "Nordic Frost",
      isDark: false,
      background: "#F0F9FF",
      text: "#0F172A",
      subtext: "#475569",
      accent: "#0EA5E9",
      roadMajor: "#0284C7",
      roadMinor: "#BAE6FD",
      border: "#7DD3FC",
      grid: "rgba(14, 165, 233, 0.15)",
      tileStyle: "light",
      filterCss: "hue-rotate(170deg) saturate(1.2) brightness(1.02)",
    },
    "terracotta-sun": {
      name: "Terracotta Sun",
      isDark: false,
      background: "#FDF6EE",
      text: "#27272A",
      subtext: "#71717A",
      accent: "#EA580C",
      roadMajor: "#9A3412",
      roadMinor: "#FED7AA",
      border: "#FDBA74",
      grid: "rgba(234, 88, 12, 0.15)",
      tileStyle: "light",
      filterCss: "sepia(0.5) hue-rotate(340deg) saturate(1.4) brightness(0.97)",
    },
    "japanese-ink": {
      name: "Japanese Sumi Ink",
      isDark: false,
      background: "#F8F6F0",
      text: "#111111",
      subtext: "#4B5563",
      accent: "#DC2626",
      roadMajor: "#1F2937",
      roadMinor: "#E5E7EB",
      border: "#9CA3AF",
      grid: "rgba(220, 38, 38, 0.15)",
      tileStyle: "light",
      filterCss: "grayscale(90%) contrast(1.4) sepia(0.1)",
    },
    "golden-hour": {
      name: "Golden Hour Glow",
      isDark: true,
      background: "#1C1917",
      text: "#FAF9F6",
      subtext: "#D6D3D1",
      accent: "#FBBF24",
      roadMajor: "#D97706",
      roadMinor: "#44403C",
      border: "#78350F",
      grid: "rgba(251, 191, 36, 0.2)",
      tileStyle: "dark",
      filterCss: "sepia(0.7) hue-rotate(350deg) saturate(1.8) brightness(0.85)",
    },
    "oceanic-deep": {
      name: "Oceanic Abyss",
      isDark: true,
      background: "#030712",
      text: "#F0FDFA",
      subtext: "#99F6E4",
      accent: "#2DD4BF",
      roadMajor: "#14B8A6",
      roadMinor: "#111827",
      border: "#0F766E",
      grid: "rgba(45, 212, 191, 0.2)",
      tileStyle: "dark",
      filterCss: "hue-rotate(140deg) saturate(2) brightness(0.75)",
    },
    "botanical-sage": {
      name: "Botanical Sage",
      isDark: false,
      background: "#F4F7F4",
      text: "#1F2937",
      subtext: "#4B5563",
      accent: "#059669",
      roadMajor: "#14532D",
      roadMinor: "#D1E7DD",
      border: "#A3E635",
      grid: "rgba(5, 150, 105, 0.15)",
      tileStyle: "light",
      filterCss: "hue-rotate(80deg) saturate(1.1) brightness(0.98)",
    },
    "synthwave-80s": {
      name: "80s Synthwave",
      isDark: true,
      background: "#1E1B4B",
      text: "#FACC15",
      subtext: "#38BDF8",
      accent: "#A855F7",
      roadMajor: "#F43F5E",
      roadMinor: "#312E81",
      border: "#EC4899",
      grid: "rgba(244, 63, 94, 0.25)",
      tileStyle: "dark",
      filterCss: "hue-rotate(240deg) saturate(2.5) contrast(1.2)",
    },
    "champagne-luxury": {
      name: "Champagne Luxury",
      isDark: false,
      background: "#FAFAF7",
      text: "#1C1917",
      subtext: "#78716C",
      accent: "#E11D48",
      roadMajor: "#78350F",
      roadMinor: "#E7E5E4",
      border: "#D6D3D1",
      grid: "rgba(225, 29, 72, 0.15)",
      tileStyle: "light",
      filterCss: "sepia(0.2) contrast(1.1) brightness(1.01)",
    },
    "mariner-nautical": {
      name: "Nautical Mariner",
      isDark: true,
      background: "#0F2A4A",
      text: "#FBF8F1",
      subtext: "#93C5FD",
      accent: "#D4AF37",
      roadMajor: "#2563EB",
      roadMinor: "#1E3A8A",
      border: "#D4AF37",
      grid: "rgba(212, 175, 55, 0.2)",
      tileStyle: "dark",
      filterCss: "hue-rotate(170deg) brightness(0.85) contrast(1.2)",
    },
    "tokyo-night": {
      name: "Tokyo Neon Night",
      isDark: true,
      background: "#13111C",
      text: "#FFFFFF",
      subtext: "#A5B4FC",
      accent: "#3B82F6",
      roadMajor: "#E11D48",
      roadMinor: "#1E1B2E",
      border: "#6366F1",
      grid: "rgba(59, 130, 246, 0.25)",
      tileStyle: "dark",
      filterCss: "hue-rotate(220deg) saturate(2.2) brightness(0.8)",
    },
    "sahara-dune": {
      name: "Sahara Dune",
      isDark: false,
      background: "#F5EBE0",
      text: "#3A2A1A",
      subtext: "#785A3C",
      accent: "#C2410C",
      roadMajor: "#B45309",
      roadMinor: "#E6D5C3",
      border: "#D4A373",
      grid: "rgba(194, 65, 12, 0.15)",
      tileStyle: "light",
      filterCss: "sepia(0.4) hue-rotate(330deg) saturate(1.3)",
    },
    "alpine-snow": {
      name: "Alpine Glacier",
      isDark: false,
      background: "#FAFAFA",
      text: "#0F172A",
      subtext: "#64748B",
      accent: "#1D4ED8",
      roadMajor: "#475569",
      roadMinor: "#E2E8F0",
      border: "#94A3B8",
      grid: "rgba(29, 78, 216, 0.15)",
      tileStyle: "light",
      filterCss: "grayscale(70%) contrast(1.2) hue-rotate(180deg)",
    },
    "volcanic-basalt": {
      name: "Volcanic Obsidian",
      isDark: true,
      background: "#18181B",
      text: "#FAFAFA",
      subtext: "#A1A1AA",
      accent: "#F97316",
      roadMajor: "#FF4500",
      roadMinor: "#27272A",
      border: "#EF4444",
      grid: "rgba(249, 115, 22, 0.2)",
      tileStyle: "dark",
      filterCss: "sepia(0.5) hue-rotate(320deg) brightness(0.8)",
    },
    "graphite-minimal": {
      name: "Graphite Platinum",
      isDark: true,
      background: "#1F2937",
      text: "#FFFFFF",
      subtext: "#9CA3AF",
      accent: "#E5E7EB",
      roadMajor: "#4B5563",
      roadMinor: "#374151",
      border: "#6B7280",
      grid: "rgba(229, 231, 235, 0.15)",
      tileStyle: "dark",
      filterCss: "grayscale(100%) contrast(1.2) brightness(0.85)",
    },
    "amethyst-dusk": {
      name: "Amethyst Dusk",
      isDark: true,
      background: "#2E1065",
      text: "#F3E8FF",
      subtext: "#E9D5FF",
      accent: "#A855F7",
      roadMajor: "#C084FC",
      roadMinor: "#4C1D95",
      border: "#A855F7",
      grid: "rgba(168, 85, 247, 0.2)",
      tileStyle: "dark",
      filterCss: "hue-rotate(210deg) saturate(2) brightness(0.8)",
    },
    "coffee-roast": {
      name: "Dark Espresso",
      isDark: true,
      background: "#1A120B",
      text: "#FAEDCD",
      subtext: "#D4A373",
      accent: "#D4A373",
      roadMajor: "#795234",
      roadMinor: "#2C1D11",
      border: "#795234",
      grid: "rgba(212, 163, 115, 0.2)",
      tileStyle: "dark",
      filterCss: "sepia(0.8) hue-rotate(330deg) brightness(0.75)",
    },
  },
  layouts: [
    { id: "circular", name: "Classic Circle Viewport", description: "Circular focal map with metadata framed below" },
    { id: "full", name: "Full Bleed Canvas", description: "Edge-to-edge vector map with framed header label" },
    { id: "minimal", name: "Minimal Clean", description: "Border-free vector graphic with overlaid typography" },
    { id: "octagon", name: "Geometric Octagon", description: "Octagonal focal frame with sharp geometric border" },
    { id: "badge", name: "Vintage Cartographic Badge", description: "Ornate heraldic badge with double ring trim" },
    { id: "inset-border", name: "Elegant Inset Frame", description: "Dual inset margin border with corner accents" },
  ],
  sizes: [
    { id: "A5", aspect: "1:1.414", width: 148, height: 210, unit: "mm" },
    { id: "A4", aspect: "1:1.414", width: 210, height: 297, unit: "mm" },
    { id: "A3", aspect: "1:1.414", width: 297, height: 420, unit: "mm" },
    { id: "A2", aspect: "1:1.414", width: 420, height: 594, unit: "mm" },
    { id: "11x14", aspect: "11:14", width: 11, height: 14, unit: "in" },
    { id: "16x20", aspect: "4:5", width: 16, height: 20, unit: "in" },
    { id: "18x24", aspect: "3:4", width: 18, height: 24, unit: "in" },
    { id: "24x36", aspect: "2:3", width: 24, height: 36, unit: "in" },
    { id: "square", aspect: "1:1", width: 500, height: 500, unit: "mm" },
    { id: "widescreen", aspect: "16:9", width: 1920, height: 1080, unit: "px" },
    { id: "phone-wallpaper", aspect: "9:16", width: 1080, height: 1920, unit: "px" },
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

  const latDeg = Math.floor(absLat);
  const latMin = Math.floor((absLat - latDeg) * 60);
  const latSec = Math.round(((absLat - latDeg) * 60 - latMin) * 60);

  const lonDeg = Math.floor(absLon);
  const lonMin = Math.floor((absLon - lonDeg) * 60);
  const lonSec = Math.round(((absLon - lonDeg) * 60 - lonMin) * 60);

  return `${latDeg}° ${latMin}' ${latSec}" ${latDir} / ${lonDeg}° ${lonMin}' ${lonSec}" ${lonDir}`;
}

async function geocodeLocation(query) {
  const q = String(query || "").trim();
  if (!q) {
    throw new ApiError("INVALID_QUERY", "Provide a location query (e.g. 'Paris, France').");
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

  return {
    id: String(loc.place_id || ""),
    name: loc.name || city,
    city,
    state,
    country,
    latitude: lat,
    longitude: lon,
    boundingBox: loc.boundingbox ? loc.boundingbox.map(Number) : [lat - 0.05, lat + 0.05, lon - 0.05, lon + 0.05],
    displayLabel: loc.display_name || "",
    formattedCoordinates: formatCoordinates(lat, lon),
  };
}

// Convert Lat/Lon to Tile X/Y at Zoom level
function lon2tile(lon, zoom) {
  return ((lon + 180) / 360) * Math.pow(2, zoom);
}

function lat2tile(lat, zoom) {
  return (
    ((1 -
      Math.log(
        Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180),
      ) /
        Math.PI) /
      2) *
    Math.pow(2, zoom)
  );
}

async function fetchRealMapTiles(lat, lon, zoom = 12, style = "dark") {
  const centerTileX = lon2tile(lon, zoom);
  const centerTileY = lat2tile(lat, zoom);

  const baseTileX = Math.floor(centerTileX);
  const baseTileY = Math.floor(centerTileY);

  const offsetX = (centerTileX - baseTileX) * 256;
  const offsetY = (centerTileY - baseTileY) * 256;

  const tileSize = 256;
  const gridRadius = 2; // 4x4 tile grid

  const tiles = [];
  const fetchPromises = [];

  const tileHost =
    style === "light"
      ? "https://basemaps.cartocdn.com/rastertiles/voyager"
      : "https://basemaps.cartocdn.com/dark_all";

  for (let dx = -gridRadius; dx <= gridRadius; dx++) {
    for (let dy = -gridRadius; dy <= gridRadius; dy++) {
      const tx = baseTileX + dx;
      const ty = baseTileY + dy;
      const url = `${tileHost}/${zoom}/${tx}/${ty}.png`;

      const tilePxX = (dx * tileSize) - offsetX;
      const tilePxY = (dy * tileSize) - offsetY;

      fetchPromises.push(
        fetch(url, { headers: { "User-Agent": USER_AGENT } })
          .then(async (res) => {
            if (!res.ok) return null;
            const buf = await res.arrayBuffer();
            const b64 = Buffer.from(buf).toString("base64");
            return {
              x: tilePxX,
              y: tilePxY,
              dataUrl: `data:image/png;base64,${b64}`,
            };
          })
          .catch(() => null),
      );
    }
  }

  const results = await Promise.all(fetchPromises);
  return results.filter(Boolean);
}

async function renderSvgPoster(options) {
  const {
    title = "PARIS",
    subtitle = "FRANCE",
    tagline = "",
    coordinates = "48° 51' 24\" N / 2° 21' 07\" E",
    themeKey = "midnight",
    layout = "circular",
    showGrid = true,
    showCoordinates = true,
    lat = 48.8566,
    lon = 2.3522,
    zoom = 12,
  } = options;

  const theme = PRESETS.themes[themeKey] || PRESETS.themes.midnight;
  const width = 800;
  const height = 1000;
  const centerX = width / 2;
  const centerY = layout === "circular" || layout === "octagon" || layout === "badge" ? 420 : 450;
  const radius = 260;

  // Fetch real map tiles for the target lat/lon
  const tileStyle = theme.tileStyle || (theme.isDark ? "dark" : "light");
  const tiles = await fetchRealMapTiles(lat, lon, zoom, tileStyle);

  let mapContentHtml = "";

  const tileImagesSvg = tiles
    .map(
      (t) =>
        `<image x="${centerX + t.x}" y="${centerY + t.y}" width="256" height="256" href="${t.dataUrl}" style="filter: ${theme.filterCss || "none"};" />`,
    )
    .join("\n");

  if (layout === "circular" || layout === "badge") {
    mapContentHtml = `
      <defs>
        <clipPath id="circleView">
          <circle cx="${centerX}" cy="${centerY}" r="${radius}" />
        </clipPath>
      </defs>

      <!-- Base Background -->
      <circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${theme.background}" />
      
      <g clip-path="url(#circleView)">
        <!-- Real OSM Map Tiles -->
        ${tileImagesSvg}

        <!-- Grid overlay -->
        ${
          showGrid
            ? `<line x1="${centerX - radius}" y1="${centerY}" x2="${centerX + radius}" y2="${centerY}" stroke="${theme.grid}" stroke-width="1" stroke-dasharray="4,4" />
               <line x1="${centerX}" y1="${centerY - radius}" x2="${centerX}" y2="${centerY + radius}" stroke="${theme.grid}" stroke-width="1" stroke-dasharray="4,4" />`
            : ""
        }
        
        <!-- Center focal pin -->
        <circle cx="${centerX}" cy="${centerY}" r="6" fill="${theme.accent}" />
        <circle cx="${centerX}" cy="${centerY}" r="14" stroke="${theme.accent}" stroke-width="1.5" fill="none" opacity="0.8" />
      </g>

      <!-- Decorative Outer Rings -->
      <circle cx="${centerX}" cy="${centerY}" r="${radius}" stroke="${theme.border}" stroke-width="3" fill="none" />
      <circle cx="${centerX}" cy="${centerY}" r="${radius + 8}" stroke="${theme.accent}" stroke-width="1" fill="none" opacity="0.6" />
      ${
        layout === "badge"
          ? `<circle cx="${centerX}" cy="${centerY}" r="${radius + 16}" stroke="${theme.border}" stroke-dasharray="6,6" stroke-width="1.5" fill="none" opacity="0.8" />`
          : ""
      }
    `;
  } else if (layout === "octagon") {
    const octPoints = [
      `${centerX - 100},${centerY - radius}`,
      `${centerX + 100},${centerY - radius}`,
      `${centerX + radius},${centerY - 100}`,
      `${centerX + radius},${centerY + 100}`,
      `${centerX + 100},${centerY + radius}`,
      `${centerX - 100},${centerY + radius}`,
      `${centerX - radius},${centerY + 100}`,
      `${centerX - radius},${centerY - 100}`,
    ].join(" ");

    mapContentHtml = `
      <defs>
        <clipPath id="octView">
          <polygon points="${octPoints}" />
        </clipPath>
      </defs>

      <g clip-path="url(#octView)">
        <rect x="40" y="40" width="${width - 80}" height="${height - 200}" fill="${theme.background}" />
        ${tileImagesSvg}
        <circle cx="${centerX}" cy="${centerY}" r="6" fill="${theme.accent}" />
      </g>

      <polygon points="${octPoints}" stroke="${theme.border}" stroke-width="3" fill="none" />
      <polygon points="${octPoints}" transform="scale(1.03) translate(-11.5, -12)" stroke="${theme.accent}" stroke-width="1" fill="none" opacity="0.6" />
    `;
  } else if (layout === "inset-border") {
    mapContentHtml = `
      <defs>
        <clipPath id="rectView">
          <rect x="50" y="50" width="${width - 100}" height="${height - 260}" rx="8" />
        </clipPath>
      </defs>

      <g clip-path="url(#rectView)">
        <rect x="50" y="50" width="${width - 100}" height="${height - 260}" fill="${theme.background}" />
        ${tileImagesSvg}
        <circle cx="${centerX}" cy="${centerY}" r="6" fill="${theme.accent}" />
      </g>
      <rect x="50" y="50" width="${width - 100}" height="${height - 260}" rx="8" stroke="${theme.border}" stroke-width="2" fill="none" />
      <rect x="62" y="62" width="${width - 124}" height="${height - 284}" rx="4" stroke="${theme.accent}" stroke-width="1" stroke-dasharray="8,4" fill="none" opacity="0.6" />
    `;
  } else {
    // Full Bleed / Minimal Rectangular layout
    mapContentHtml = `
      <defs>
        <clipPath id="rectView">
          <rect x="40" y="40" width="${width - 80}" height="${height - 240}" rx="12" />
        </clipPath>
      </defs>

      <g clip-path="url(#rectView)">
        <rect x="40" y="40" width="${width - 80}" height="${height - 240}" fill="${theme.background}" />
        ${tileImagesSvg}
        <circle cx="${centerX}" cy="${centerY}" r="6" fill="${theme.accent}" />
        <circle cx="${centerX}" cy="${centerY}" r="14" stroke="${theme.accent}" stroke-width="1.5" fill="none" opacity="0.8" />
      </g>
      <rect x="40" y="40" width="${width - 80}" height="${height - 240}" rx="12" stroke="${theme.border}" stroke-width="2" fill="none" />
    `;
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 800; letter-spacing: 0.25em; text-transform: uppercase; fill: ${theme.text}; }
    .subtitle { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-weight: 500; letter-spacing: 0.35em; text-transform: uppercase; fill: ${theme.accent}; }
    .coords { font-family: 'Courier New', monospace; font-weight: 400; letter-spacing: 0.15em; fill: ${theme.subtext}; }
    .tagline { font-family: 'Georgia', serif; font-style: italic; letter-spacing: 0.05em; fill: ${theme.subtext}; }
  </style>

  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${theme.background}" />

  <!-- Outer Border Frame -->
  <rect x="20" y="20" width="${width - 40}" height="${height - 40}" stroke="${theme.border}" stroke-width="1" fill="none" opacity="0.4" />

  <!-- Map Graphic Area -->
  ${mapContentHtml}

  <!-- Cartographic Divider -->
  <line x1="${centerX - 70}" y1="${height - 180}" x2="${centerX + 70}" y2="${height - 180}" stroke="${theme.accent}" stroke-width="2" />
  <circle cx="${centerX}" cy="${height - 180}" r="4" fill="${theme.accent}" />

  <!-- Typography & Metadata -->
  <text x="${centerX}" y="${height - 130}" class="title" font-size="34" text-anchor="middle">${escapeXml(title)}</text>
  <text x="${centerX}" y="${height - 95}" class="subtitle" font-size="14" text-anchor="middle">${escapeXml(subtitle)}</text>

  ${
    showCoordinates && coordinates
      ? `<text x="${centerX}" y="${height - 65}" class="coords" font-size="12" text-anchor="middle">${escapeXml(coordinates)}</text>`
      : ""
  }

  ${
    tagline
      ? `<text x="${centerX}" y="${height - 45}" class="tagline" font-size="11" text-anchor="middle">${escapeXml(tagline)}</text>`
      : ""
  }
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

  const lat = locationData ? locationData.latitude : parseFloat(input.latitude || 28.6139);
  const lon = locationData ? locationData.longitude : parseFloat(input.longitude || 77.2090);
  const zoom = input.zoom ? parseInt(input.zoom, 10) : 12;

  const rawTitle = input.title || (locationData ? locationData.city || locationData.name : "DELHI");
  const rawSubtitle = input.subtitle || (locationData ? locationData.country || locationData.state : "INDIA");

  const title = String(rawTitle).toUpperCase();
  const subtitle = String(rawSubtitle).toUpperCase();
  const coordinates = input.coordinates || (locationData ? locationData.formattedCoordinates : formatCoordinates(lat, lon));
  const tagline = input.tagline || "";
  const themeKey = input.theme || input.style || "terracotta-sun";
  const layout = input.layout || "circular";
  const format = String(input.format || "svg").toLowerCase();

  const svg = await renderSvgPoster({
    title,
    subtitle,
    tagline,
    coordinates,
    themeKey,
    layout,
    showGrid: input.showGrid !== false,
    showCoordinates: input.showCoordinates !== false,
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
        layout,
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

  const lat = locationData ? locationData.latitude : parseFloat(input.latitude || 28.6139);
  const lon = locationData ? locationData.longitude : parseFloat(input.longitude || 77.2090);
  const themeKey = input.theme || input.style || "midnight";
  const theme = PRESETS.themes[themeKey] || PRESETS.themes.midnight;

  const spec = {
    version: 8,
    name: `City Map - ${input.title || (locationData ? locationData.city : "Custom")}`,
    center: [lon, lat],
    zoom: input.zoom ? parseFloat(input.zoom) : 12,
    bearing: 0,
    pitch: 0,
    metadata: {
      "cityapi:theme": themeKey,
      "cityapi:title": input.title || (locationData ? locationData.city : "DELHI"),
      "cityapi:subtitle": input.subtitle || (locationData ? locationData.country : "INDIA"),
      "cityapi:coordinates": locationData ? locationData.formattedCoordinates : formatCoordinates(lat, lon),
    },
    sources: {
      carto: {
        type: "raster",
        tiles: ["https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"],
        tileSize: 256,
      },
    },
    layers: [
      {
        id: "carto-tiles",
        type: "raster",
        source: "carto",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  };

  json(res, 200, {
    ok: true,
    data: spec,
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
  renderSvgPoster,
  escapeXml,
  authorize,
};
