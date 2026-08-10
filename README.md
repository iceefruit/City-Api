# Terraink API 🗺️🎨

A fast, high-performance Cartographic Map Poster API built for Vercel. Inspired by [Terraink](https://github.com/yousifamanuel/terraink), this serverless API resolves location geocoding, generates cartographic theme specs, and renders customizable vector SVG map posters on demand with zero external dependencies.

---

## ⚡ Features

- **Custom Cartographic Map Poster Rendering:** Generates SVG map posters with custom titles, subtitles, coordinates, theme color palettes, and circular/octagonal/badge viewports.
- **25 Curated Map Themes:** Includes `midnight`, `warm-vintage`, `blueprint`, `minimal-dark`, `pastel`, `copper`, `monochrome`, `emerald`, `cyberpunk`, `nordic-frost`, `terracotta-sun`, `japanese-ink`, `golden-hour`, `oceanic-deep`, `botanical-sage`, `synthwave-80s`, `champagne-luxury`, `mariner-nautical`, `tokyo-night`, `sahara-dune`, `alpine-snow`, `volcanic-basalt`, `graphite-minimal`, `amethyst-dusk`, and `coffee-roast`.
- **6 Poster Layout Styles:** `circular`, `full`, `minimal`, `octagon`, `badge`, and `inset-border`.
- **11 Poster Sizes:** `A5`, `A4`, `A3`, `A2`, `11x14`, `16x20`, `18x24`, `24x36`, `square`, `widescreen`, and `phone-wallpaper`.
- **Location Geocoding:** Built-in integration with OpenStreetMap Nominatim for resolving city names, countries, bounding boxes, and formatted DMS coordinates.
- **MapLibre Spec Generator:** Generates full MapLibre GL style JSON specs and GeoJSON metadata for interactive map client integration.
- **100% Serverless & Web-Only:** Built for Vercel (Node 22) with zero physical server requirements or native GPU dependencies.

---

## 📡 API Endpoints

### 1. `GET /api/v1/health`
Check service status and available routes.

---

### 2. `GET /api/v1/presets`
Retrieve list of all 25 cartographic color themes, 6 poster layouts, and 11 poster sizes.

---

### 3. `GET` / `POST` `/api/v1/geocode`
Resolve place names into coordinates and metadata.

* **Query / Body:** `{"query": "Tokyo, Japan"}`
* **Response:**
```json
{
  "ok": true,
  "data": {
    "id": "123456",
    "name": "Tokyo",
    "city": "Tokyo",
    "country": "Japan",
    "latitude": 35.6762,
    "longitude": 139.6503,
    "formattedCoordinates": "35° 40' 34\" N / 139° 39' 1\" E"
  }
}
```

---

### 4. `GET` / `POST` `/api/v1/poster/render`
Render a scalable SVG map poster.

* **Headers:** `Authorization: Bearer <API_KEY>` (when `API_KEY` is set in production)
* **Query / Body Parameters:**
  - `location`: `"Tokyo, Japan"` (or `query` / `q`)
  - `title`: `"TOKYO"` (Optional custom header)
  - `subtitle`: `"JAPAN"` (Optional custom subheader)
  - `theme`: `"tokyo-night"` (Default: `"midnight"`, see `/api/v1/presets` for all 25 themes)
  - `layout`: `"badge"` (Options: `"circular"`, `"full"`, `"minimal"`, `"octagon"`, `"badge"`, `"inset-border"`)
  - `format`: `"svg"` (or `"json"` to receive SVG wrapped in JSON object)

---

### 5. `GET` / `POST` `/api/v1/poster/spec`
Generate MapLibre GL style configuration spec.

---

## 🛠️ Setup & Local Development

1. **Clone & Install:**
   ```bash
   cd Terraink-Api
   npm install
   ```

2. **Run Tests & Checks:**
   ```bash
   npm test
   npm run check
   ```

---

## 🚀 Vercel Deployment

Deploy directly to Vercel via CLI:

```bash
npx vercel
```

---

## 📄 License

[MIT](LICENSE) &copy; 2026 [iceefruit](https://github.com/iceefruit)
