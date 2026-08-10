"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/index.js");
const { _test } = require("../api/index.js");

test("formatCoordinates formats DMS correctly", () => {
  const result = _test.formatCoordinates(48.8566, 2.3522);
  assert.match(result, /48° 51' 24" N \/ 2° 21' 8" E/);

  const southWest = _test.formatCoordinates(-33.8688, -151.2093);
  assert.match(southWest, /33° 52' 8" S \/ 151° 12' 33" W/);
});

test("PRESETS includes expanded 25 themes, 6 layouts, and 11 sizes", () => {
  assert.equal(Object.keys(_test.PRESETS.themes).length, 25);
  assert.ok(_test.PRESETS.themes["nordic-frost"]);
  assert.ok(_test.PRESETS.themes["japanese-ink"]);
  assert.ok(_test.PRESETS.themes["tokyo-night"]);
  assert.ok(_test.PRESETS.themes["synthwave-80s"]);
  assert.equal(_test.PRESETS.layouts.length, 6);
  assert.equal(_test.PRESETS.sizes.length, 11);
});

test("escapeXml sanitizes special characters", () => {
  assert.equal(
    _test.escapeXml('<Paris & "France">'),
    "&lt;Paris &amp; &quot;France&quot;&gt;",
  );
});

test("renderSvgPoster handles multiple themes and layouts", async () => {
  const svgCircle = await _test.renderSvgPoster({
    title: "TOKYO",
    subtitle: "JAPAN",
    themeKey: "tokyo-night",
    layout: "circular",
  });
  assert.ok(svgCircle.includes("TOKYO"));
  assert.ok(svgCircle.includes("#13111C")); // Tokyo night background

  const svgOctagon = await _test.renderSvgPoster({
    title: "KYOTO",
    subtitle: "JAPAN",
    themeKey: "japanese-ink",
    layout: "octagon",
  });
  assert.ok(svgOctagon.includes("polygon points="));

  const svgBadge = await _test.renderSvgPoster({
    title: "OSLO",
    subtitle: "NORWAY",
    themeKey: "nordic-frost",
    layout: "badge",
  });
  assert.ok(svgBadge.includes("stroke-dasharray="));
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
    url: "/api/v1/poster/render?title=OSLO&subtitle=NORWAY&theme=nordic-frost&layout=badge",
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
  assert.ok(body.includes("OSLO"));
  assert.ok(body.includes("NORWAY"));
});
