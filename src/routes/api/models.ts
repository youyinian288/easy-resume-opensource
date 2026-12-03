import { createFileRoute } from "@tanstack/react-router";
import { handleModelsRequest } from "@/server/ai/modelDiscovery";

export const Route = createFileRoute("/api/models")({
  server: { handlers: { POST: ({ request }) => handleModelsRequest(request) } },
});
