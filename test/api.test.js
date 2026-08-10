"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/index.js");
const { _test } = require("../api/index.js");

test("formatCoordinates formats decimal coordinates correctly", () => {
  const result = _test.formatCoordinates(52.3759, 9.732);
  assert.equal(result, "52.3759° N / 9.7320° E");
});

test("PRESETS includes core themes", () => {
  assert.ok(_test.PRESETS.themes.midnight);
  assert.ok(_test.PRESETS.themes["minimal-dark"]);
  assert.ok(_test.PRESETS.themes["warm-vintage"]);
  assert.ok(_test.PRESETS.themes["terracotta-sun"]);
});

test("escapeXml sanitizes special characters", () => {
  assert.equal(
    _test.escapeXml('<Hanover & "Germany">'),
    "&lt;Hanover &amp; &quot;Germany&quot;&gt;",
  );
});

test("renderVectorSvgPoster generates true vector SVG poster", async () => {
  const svg = await _test.renderVectorSvgPoster({
    title: "HANOVER",
    subtitle: "GERMANY",
    coordinates: "52.3759° N / 9.7320° E",
    themeKey: "minimal-dark",
    lat: 52.3759,
    lon: 9.732,
    bbox: [52.33, 9.67, 52.42, 9.79],
  });

  assert.ok(svg.includes("<?xml"));
  assert.ok(svg.includes('<svg width="1000" height="750"'));
  assert.ok(svg.includes("H A N O V E R"));
  assert.ok(svg.includes("GERMANY"));
  assert.ok(svg.includes("52.3759° N / 9.7320° E"));
  assert.ok(svg.includes("© terraink.app"));
  assert.ok(svg.includes("© OpenStreetMap contributors"));
});

test("handler endpoints respond correctly", async () => {
  const req = {
    method: "GET",
    url: "/api/v1/health",
    headers: {},
  };

  let statusCode = 0;
  let headers = {};
  let body = "";

  const res = {
    setHeader(k, v) {
      headers[k] = v;
    },
    end(data) {
      body = data;
    },
    set statusCode(code) {
      statusCode = code;
    },
    get statusCode() {
      return statusCode;
    },
  };

  await handler(req, res);

  assert.equal(statusCode, 200);
  assert.equal(headers["Content-Type"], "application/json; charset=utf-8");
  const parsed = JSON.parse(body);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.service, "City API");
});

test("handler returns SVG for poster render GET request", async () => {
  const req = {
    method: "GET",
    url: "/api/v1/poster/render?title=HANOVER&subtitle=GERMANY&theme=minimal-dark",
    headers: {},
  };

  let statusCode = 0;
  let headers = {};
  let body = "";

  const res = {
    setHeader(k, v) {
      headers[k] = v;
    },
    end(data) {
      body = data;
    },
    set statusCode(code) {
      statusCode = code;
    },
    get statusCode() {
      return statusCode;
    },
  };

  await handler(req, res);

  assert.equal(statusCode, 200);
  assert.equal(headers["Content-Type"], "image/svg+xml; charset=utf-8");
  assert.ok(body.includes("H A N O V E R"));
  assert.ok(body.includes("GERMANY"));
});
