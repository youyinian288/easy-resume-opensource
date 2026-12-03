import { createFileRoute } from "@tanstack/react-router";
import { handleTextRequest } from "@/server/ai/textHandler";

export const Route = createFileRoute("/api/ai-test")({
  server: { handlers: { POST: ({ request }) => handleTextRequest(request, "test") } },
});
