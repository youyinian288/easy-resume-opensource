import type { PropsWithChildren } from "react";
import { cn } from "@/shared/utils/formatters";

interface NavGlyphProps {
  size?: number;
  className?: string;
}

function NavGlyphFrame({
  size = 20,
  className,
  children,
}: PropsWithChildren<NavGlyphProps>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function IconResumes(props: NavGlyphProps) {
  return (
    <NavGlyphFrame {...props}>
      <path d="M14.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5L14.5 3Z" />
      <path d="M14.5 3v5.5H20" />
      <circle cx="10" cy="9" r="1.5" />
      <path d="M7.5 14a2.5 2.5 0 0 1 5 0M7.5 17h9M7.5 19.5h6" />
    </NavGlyphFrame>
  );
}

export function IconTemplates(props: NavGlyphProps) {
  return (
    <NavGlyphFrame {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <path d="M6.5 6.5H8v11H6.5" />
      <rect x="11.5" y="6.5" width="6" height="4" rx="0.5" />
      <rect x="11.5" y="13.5" width="6" height="4" rx="0.5" />
    </NavGlyphFrame>
  );
}

export function IconSettings(props: NavGlyphProps) {
  return (
    <NavGlyphFrame {...props}>
      <path d="M3 7.5h4.5m5 0H21M3 16.5h8.5m5 0H21" />
      <circle cx="10" cy="7.5" r="2.5" />
      <circle cx="14" cy="16.5" r="2.5" />
    </NavGlyphFrame>
  );
}

export function IconAI(props: NavGlyphProps) {
  return (
    <NavGlyphFrame {...props}>
      <path d="M4 20v-2c0-5 3-6 6-8 2-1.5 3-3.5 3-4.2" />
      <path d="M4.2 16c1.8-4.5 4.8-3 7.8-3 3.5 0 6-1 7.1-2.45" />
      <path d="M10 12.9c3 .3 3 6.1 7.2 6.1" />
      <circle cx="13" cy="4" r="1.8" />
      <circle cx="20" cy="9" r="1.8" />
      <circle cx="19" cy="19" r="1.8" />
    </NavGlyphFrame>
  );
}

export function IconInterview(props: NavGlyphProps) {
  return (
    <NavGlyphFrame {...props}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="m9 10 2 2 4-4" />
    </NavGlyphFrame>
  );
}

export function PdfIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-full w-full", className)}
    >
      <path
        d="M4 4C4 2.89543 4.89543 2 6 2H14L20 8V20C20 21.1046 19.1046 22 18 22H6C4.89543 22 4 21.1046 4 20V4Z"
        fill="#EF4444"
      />
      <path d="M14 2V8H20L14 2Z" fill="#FECACA" fillOpacity="0.9" />
      <g fill="white">
        <path d="M7 11.5H8.8C9.35228 11.5 9.8 11.9477 9.8 12.5C9.8 13.0523 9.35228 13.5 8.8 13.5H8V15H7V11.5ZM8.8 12.5H8V11.5H8.8V12.5Z" />
        <path d="M11 11.5H12.5C13.3284 11.5 14 12.1716 14 13C14 13.8284 13.3284 14.5 12.5 14.5H12V15H11V11.5ZM12.5 13.5C12.7761 13.5 13 13.2761 13 13C13 12.7239 12.7761 12.5 12.5 12.5H12V13.5H12.5Z" />
        <path d="M15 11.5H17.5V12.5H16V13H17.5V14H16V15H15V11.5Z" />
      </g>
    </svg>
  );
}
