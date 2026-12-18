import { createInterface } from "node:readline";
import { BRAND } from "@/config/brand";
import { handleMcpJsonRpcMessage } from "./server";

const MAX_MCP_BATCH_SIZE = 20;

const siteUrl = (
  process.env.LUCKY_RESUME_SITE_URL?.trim() ||
  process.env.VITE_SITE_URL?.trim() ||
  BRAND.siteUrl
).replace(/\/+$/, "");

const ctx = { siteUrl };

const rl = createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

// Serialize message handling in arrival order while ensuring stdout only emits NDJSON.
let queue: Promise<void> = Promise.resolve();

function writeResponse(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  queue = queue
    .then(async () => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        writeResponse({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error: invalid JSON" },
        });
        return;
      }

      if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
          writeResponse({
            jsonrpc: "2.0",
            id: null,
            error: { code: -32600, message: "Invalid Request: empty batch" },
          });
          return;
        }
        if (parsed.length > MAX_MCP_BATCH_SIZE) {
          writeResponse({
            jsonrpc: "2.0",
            id: null,
            error: {
              code: -32600,
              message: `Invalid Request: batch size exceeds ${MAX_MCP_BATCH_SIZE}`,
            },
          });
          return;
        }
        const results = await Promise.all(
          parsed.map((item) => handleMcpJsonRpcMessage(item, ctx))
        );
        const nonNull = results.filter((r) => r !== null);
        if (nonNull.length > 0) {
          writeResponse(nonNull);
        }
        return;
      }

      const response = await handleMcpJsonRpcMessage(parsed, ctx);
      if (response !== null) {
        writeResponse(response);
      }
    })
    .catch((error) => {
      console.error("[lucky-resume-mcp stdio] Unexpected error:", error);
    });
});

rl.on("close", () => {
  void queue.finally(() => {
    process.exit(0);
  });
});
