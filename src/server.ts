import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import {
  handleAgentCardRequest,
  handleMcpDiscoveryRequest,
  handleMcpHttpRequest,
  isAgentCardPath,
  isMcpDiscoveryPath,
  isMcpRequestPath,
  tryHandleMarkdownNegotiation,
} from "./mcp/http";

const handleRequest = createStartHandler(defaultStreamHandler);

function applySecurityHeaders(
  response: Response,
  pathname: string,
  isPrivateRoute: boolean
): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  if (
    !isMcpRequestPath(pathname) &&
    !isMcpDiscoveryPath(pathname) &&
    !isAgentCardPath(pathname)
  ) {
    headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  if (isPrivateRoute) {
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(...args: Parameters<typeof handleRequest>) {
    const [request] = args;
    const pathname = new URL(request.url).pathname;
    if (isMcpRequestPath(pathname)) {
      return applySecurityHeaders(
        await handleMcpHttpRequest(request),
        pathname,
        false
      );
    }
    if (isMcpDiscoveryPath(pathname)) {
      return applySecurityHeaders(
        await handleMcpDiscoveryRequest(request),
        pathname,
        false
      );
    }
    if (isAgentCardPath(pathname)) {
      return applySecurityHeaders(
        await handleAgentCardRequest(request),
        pathname,
        false
      );
    }

    const markdownResponse = tryHandleMarkdownNegotiation(request);
    if (markdownResponse) {
      return applySecurityHeaders(markdownResponse, pathname, false);
    }

    const isPrivateRoute =
      pathname === "/app" ||
      pathname.startsWith("/app/") ||
      pathname === "/auth" ||
      pathname.startsWith("/auth/");
    const response = await handleRequest(...args);
    return applySecurityHeaders(response, pathname, isPrivateRoute);
  },
};
