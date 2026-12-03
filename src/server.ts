import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

const handleRequest = createStartHandler(defaultStreamHandler);

export default {
  async fetch(...args: Parameters<typeof handleRequest>) {
    const response = await handleRequest(...args);
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
