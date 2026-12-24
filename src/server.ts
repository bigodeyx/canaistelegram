import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => ((m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry)),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

// Measure only successful public HTML navigations. These durations contain no
// identifiers, query values or database data; they describe the worker's time
// to return a response, not the full streamed body or the visitor's network.
function withPublicServerTiming(request: Request, response: Response, start: number, entryReady: number): Response {
  const pathname = new URL(request.url).pathname;
  if (request.method !== "GET" || response.status !== 200 ||
      !(pathname === "/" || pathname === "/grupos" || pathname === "/canais" ||
        /^\/(categoria|canal)\/[^/]+\/?$/.test(pathname)) ||
      !(response.headers.get("content-type") ?? "").includes("text/html")) {
    return response;
  }
  const end = performance.now();
  const duration = (value: number) => Math.max(0, value).toFixed(1);
  const headers = new Headers(response.headers);
  headers.append("Server-Timing", [
    `tg_entry;dur=${duration(entryReady - start)}`,
    `tg_ssr;dur=${duration(end - entryReady)}`,
    `tg_total;dur=${duration(end - start)}`,
  ].join(", "));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const start = performance.now();
      const handler = await getServerEntry();
      const entryReady = performance.now();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return withPublicServerTiming(request, normalized, start, entryReady);
    } catch (error) {
      console.error(error);
      return brandedErrorResponse();
    }
  },
};
