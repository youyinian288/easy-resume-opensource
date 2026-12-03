import { createFileRoute } from "@tanstack/react-router";
import { handleSchoolLogoSearch } from "@/server/media/universityLogosHandler";

export const Route = createFileRoute("/api/school-logos")({
  server: { handlers: { GET: ({ request }) => handleSchoolLogoSearch(request) } },
});
