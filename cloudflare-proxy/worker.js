const GEMINI_UPSTREAM_ORIGIN = "https://generativelanguage.googleapis.com";

const STRIPPED_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "cf-ew-via",
  "cdn-loop",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-real-ip",
]);

const STRIPPED_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
]);

function buildCorsHeaders(request) {
  const headers = new Headers();
  const origin = request.headers.get("origin");
  headers.set("Access-Control-Allow-Origin", origin || "*");
  headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  headers.set(
    "Access-Control-Allow-Headers",
    request.headers.get("access-control-request-headers") ||
      "Content-Type, Authorization, x-goog-api-key, x-goog-api-client",
  );
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

const worker = {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request),
      });
    }

    const incomingUrl = new URL(request.url);
    const upstreamUrl = new URL(
      `${incomingUrl.pathname}${incomingUrl.search}`,
      GEMINI_UPSTREAM_ORIGIN,
    );

    const upstreamHeaders = new Headers();
    for (const [key, value] of request.headers.entries()) {
      if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
        upstreamHeaders.set(key, value);
      }
    }

    const hasBody = request.method !== "GET" && request.method !== "HEAD";

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(upstreamUrl.toString(), {
        method: request.method,
        headers: upstreamHeaders,
        body: hasBody ? request.body : undefined,
        redirect: "follow",
      });
    } catch {
      return new Response(
        JSON.stringify({
          error: {
            code: 502,
            message: "Upstream Gemini API is unreachable from proxy",
            status: "UNAVAILABLE",
          },
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        },
      );
    }

    const responseHeaders = new Headers();
    for (const [key, value] of upstreamResponse.headers.entries()) {
      if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    }

    const origin = request.headers.get("origin");
    if (origin) {
      responseHeaders.set("Access-Control-Allow-Origin", origin);
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  },
};

export default worker;
