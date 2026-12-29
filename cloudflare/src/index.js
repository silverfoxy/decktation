import { handlePrArtifact } from "./pr-artifacts.js";

// Keep GitHub Pages on its github.io hostname: assigning the Worker domain to
// Pages would redirect the origin back to this Worker.
const UPSTREAM_BASE = "https://silverfoxy.github.io/decktation";
const UPSTREAM_CATALOG = `${UPSTREAM_BASE}/store/plugins.json`;
const LANDING_LOCALES = new Set(["es", "de", "fr", "ja", "ko", "pl", "pt", "ru", "zh"]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "X-Decky-Version",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

function withCors(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS_HEADERS)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function handleCatalog(request, testing = false) {
  const headers = new Headers({ Accept: "application/json" });
  const deckyVersion = request.headers.get("X-Decky-Version");
  if (deckyVersion) headers.set("X-Decky-Version", deckyVersion);

  try {
    const target = new URL(testing ? `${UPSTREAM_BASE}/store/testing/plugins.json` : UPSTREAM_CATALOG);
    if (testing) {
      // Pages caches mutable catalogs for ten minutes. Use a fresh origin key
      // and prevent Decky's client from retaining obsolete PR selections.
      target.searchParams.set("catalog_refresh", String(Date.now()));
      headers.set("Cache-Control", "no-cache");
    }
    const upstream = await fetch(target.href, {
      method: request.method,
      headers,
      redirect: "manual",
      ...(testing ? { cf: { cacheTtl: 0, cacheEverything: false } } : {}),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      throw new Error("Unexpected catalog redirect");
    }
    const response = withCors(upstream);
    if (testing) {
      response.headers.set("Cache-Control", "no-store");
      for (const name of ["Age", "Expires", "ETag"]) response.headers.delete(name);
    }
    return response;
  } catch {
    return new Response(
      request.method === "HEAD" ? null : JSON.stringify({
        error: "Unable to fetch the Decktation plugin catalog",
      }),
      {
        status: 502,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
        },
      },
    );
  }
}

async function handleSite(request, url) {
  const upstreamPath = url.pathname === "/downloads/" || url.pathname === "/downloads/index.html"
    ? "/index.html" : url.pathname;
  const upstreamUrl = `${UPSTREAM_BASE}${upstreamPath}${url.search}`;

  // ZIPs exceed Workers' static-asset file size limit. Let the artifact origin
  // serve downloads directly, including Range requests and HEAD probes.
  if (url.pathname.endsWith(".zip")) {
    const release = /^\/releases\/(v[0-9A-Za-z.+-]+)\/(?:decktation|Decktation)\.zip$/.exec(url.pathname);
    const latestStable = ["/latest.zip", "/decktation.zip", "/Decktation.zip",
      "/releases/latest/decktation.zip", "/releases/latest/Decktation.zip"].includes(url.pathname);
    const latestAsset = url.pathname === "/Decktation-rootless.zip"
      ? "Decktation-rootless.zip"
      : latestStable ? "Decktation.zip" : null;
    const target = release
      ? `https://github.com/silverfoxy/decktation/releases/download/${release[1]}/Decktation.zip${url.search}`
      : latestAsset
        ? `https://github.com/silverfoxy/decktation/releases/latest/download/${latestAsset}${url.search}`
        : upstreamUrl.replace(/(\/branches\/[^/]+\/)decktation\.zip(?=\?|$)/, "$1Decktation.zip");
    return new Response(null, {
      status: 302,
      headers: { Location: target, "Cache-Control": "no-store" },
    });
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      redirect: "manual",
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("Location");
      const target = location && new URL(location, upstreamUrl);
      // Preserve Pages' trailing-slash redirects under the public hostname,
      // while refusing redirects to a custom domain (which could cause a loop).
      if (!target || !target.href.startsWith(`${UPSTREAM_BASE}/`)) {
        throw new Error("Unexpected site redirect");
      }
      return new Response(null, {
        status: upstream.status,
        headers: {
          Location: `${url.origin}${target.href.slice(UPSTREAM_BASE.length)}`,
        },
      });
    }
    return upstream;
  } catch {
    return new Response(request.method === "HEAD" ? null : "Unable to fetch Decktation downloads", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (url.pathname === "/discord" || url.pathname === "/discord/") {
      return new Response(null, {
        status: 302,
        headers: { Location: "https://discord.gg/Pundyncw8B", "Cache-Control": "no-store" },
      });
    }
    const isTestingVersions = url.pathname === "/testing/plugins.json/versions";
    if (isTestingVersions) {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", { status: 405, headers: { ...CORS_HEADERS, Allow: "GET, HEAD, OPTIONS" } });
      }
      // Decky appends /versions to the Custom URL. Avoid surprising automatic
      // upgrades between experimental branches; users choose versions manually.
      return new Response(request.method === "HEAD" ? null : "{}", {
        status: 200,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
      });
    }
    const isTestingCatalog = url.pathname === "/testing/plugins.json";
    const isCatalog = isTestingCatalog || url.pathname === "/plugins.json" || url.pathname === "/store/plugins.json";

    if (isCatalog && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: isCatalog
          ? { ...CORS_HEADERS, Allow: "GET, HEAD, OPTIONS" }
          : { Allow: "GET, HEAD" },
      });
    }
    if (url.pathname.startsWith("/pulls/") && url.pathname.endsWith(".zip")) return handlePrArtifact(request, env, url);
    if (isCatalog) return handleCatalog(request, isTestingCatalog);
    if (url.pathname === "/downloads") {
      return new Response(null, {
        status: 308,
        headers: { Location: `${url.origin}/downloads/${url.search}` },
      });
    }
    const localeRoute = /^\/([^/]+)(?:\/|\/index\.html)?$/.exec(url.pathname);
    if (["/", "/index.html", "/styles.css", "/app.js", "/robots.txt", "/sitemap.xml"].includes(url.pathname)
      || (localeRoute && LANDING_LOCALES.has(localeRoute[1]))
      || /^\/(?:walkthrough|changelog)(?:\/|$)/.test(url.pathname)
      || url.pathname.startsWith("/_astro/") || url.pathname.startsWith("/assets/") || url.pathname.startsWith("/vendor/")) {
      return env.ASSETS.fetch(request);
    }
    return handleSite(request, url);
  },
};
