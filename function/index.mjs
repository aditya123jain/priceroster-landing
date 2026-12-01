import { Pool } from "pg";

const ALLOWED = new Set([
  "https://priceroster.onrender.com",
  "https://b2b.alphapick.in",
]);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});
pool.on("error", (err) => {
  console.error("pg pool error", err && err.code);
});

const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && ALLOWED.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function isEmail(value) {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

function clip(value, max) {
  if (value == null) return null;
  const text = String(value).trim();
  return text ? text.slice(0, max) : null;
}

function clientIp(request) {
  const raw =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("cf-connecting-ip") ||
    "";
  return raw.split(",")[0].trim() || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

async function readBody(request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return await request.json();
  }
  if (contentType.includes("form")) {
    const form = await request.formData();
    const body = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") body[key] = value;
    }
    return body;
  }
  return {};
}

function json(status, payload, origin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

export default {
  async fetch(request) {
    const origin = request.headers.get("origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method === "GET") {
      return json(200, { ok: true }, origin);
    }
    if (request.method !== "POST") {
      return json(405, { error: "method_not_allowed" }, origin);
    }
    if (isRateLimited(clientIp(request))) {
      return json(429, { error: "rate_limited" }, origin);
    }

    let body;
    try {
      body = await readBody(request);
    } catch {
      return json(400, { error: "invalid_body" }, origin);
    }

    if (body && body._gotcha) {
      return json(200, { ok: true }, origin);
    }

    const email = String((body && body.email) || "")
      .trim()
      .toLowerCase();
    if (!isEmail(email)) {
      return json(400, { error: "invalid_email" }, origin);
    }

    const store_url = clip(body.store_url, 500);
    const plan = clip(body.plan, 100);
    const price_lists = clip(body.price_lists, 100);
    const source = clip(body.source, 100) || "landing";

    try {
      await pool.query(
        `INSERT INTO waitlist (email, store_url, plan, price_lists, source)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO NOTHING`,
        [email, store_url, plan, price_lists, source],
      );
      return json(200, { ok: true }, origin);
    } catch (err) {
      console.error("waitlist insert failed", err && err.code);
      return json(500, { error: "server_error" }, origin);
    }
  },
};
