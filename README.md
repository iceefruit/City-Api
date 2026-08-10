# City API

A fast, serverless-oriented API built for Vercel that resolves locations into customizable vector SVG city map posters, cartographic theme presets, and MapLibre GL specs. It provides instant rendering and geocoding with zero external dependencies, making it perfect for Discord bots, web applications, and print services.

## Features

- **Custom Map Posters:** Renders scalable vector SVG city map posters with customizable titles, subtitles, coordinates, and frames.
- **Curated Theme Presets:** Includes 25 hand-crafted color palettes (`midnight`, `warm-vintage`, `blueprint`, `tokyo-night`, `japanese-ink`, etc.).
- **Flexible Frame Layouts:** Supports 6 layout styles (`circular`, `full`, `minimal`, `octagon`, `badge`, and `inset-border`).
- **Location Geocoding:** Built-in OpenStreetMap Nominatim resolution for coordinates, bounding boxes, and formatted DMS coordinates.
- **Serverless Ready:** Built to run efficiently as a Vercel serverless function with zero physical server requirements.

## Usage

### Endpoints

- **POST / GET** `/api/v1/poster/render` — Render vector SVG city map posters
- **GET** `/api/v1/presets` — List all themes, layouts, and poster sizes
- **POST / GET** `/api/v1/geocode` — Resolve place names to coordinates
- **POST / GET** `/api/v1/poster/spec` — Generate MapLibre GL style configuration specs
- **GET** `/api/v1/health` — Check service health and route status

### Request Headers

- `Authorization: Bearer <YOUR_API_KEY>` (or `x-api-key: <YOUR_API_KEY>`)

### Request Example (JSON)

```json
{
  "location": "Tokyo, Japan",
  "title": "TOKYO",
  "subtitle": "JAPAN",
  "theme": "tokyo-night",
  "layout": "badge"
}
```

### Response

The `/api/v1/poster/render` endpoint returns a direct `image/svg+xml` binary vector graphic (or structured JSON payload when `format=json`).

## Setup & Deployment

1. **Deploy to Vercel:** Deploy this repository to your Vercel account.
2. **Environment Variables:** Set the `API_KEY` in your Vercel project settings (required for production use). This will be used for Bearer authentication.
3. **CORS:** You can optionally configure `CORS_ORIGIN` for browser-based access.

> **Warning:** Never commit your `API_KEY` or other secrets to the repository.

## Development

Run local tests and syntax checks with:

```bash
npm test
npm run check
```
