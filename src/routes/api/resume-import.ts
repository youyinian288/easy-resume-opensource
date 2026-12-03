import { createFileRoute } from "@tanstack/react-router";
import { handleResumeImport } from "@/server/ai/resumeImportHandler";

export const Route = createFileRoute("/api/resume-import")({
  server: {
    handlers: {
      POST: ({ request }) => handleResumeImport(request),
    },
  },
});
