import { BookOpen } from "lucide-react";

export default function SectionGlyph({ icon }: { icon?: string }) {
  if (icon === "publications") {
    return (
      <BookOpen
        className="inline-block h-[1em] w-[1em] align-[-0.125em]"
        aria-hidden="true"
      />
    );
  }
  return <>{icon}</>;
}
