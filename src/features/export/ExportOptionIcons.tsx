import React from "react";

export interface ExportIconProps {
  className?: string;
  isLoading?: boolean;
}

interface FrostedBadgeShellProps {
  idPrefix: string;
  blurDeviation?: number;
  glowFill: string;
  glowRect: { x: number; y: number; width: number; height: number; rx: number; opacity?: number };
  baseRect: { x: number; y: number; width: number; height: number; rx: number; fill: string };
  plateRect: { x: number; y: number; width: number; height: number; rx: number };
  glassStartOpacity?: number;
  glassEndOpacity?: number;
  borderEndOpacity?: number;
  className?: string;
  children: React.ReactNode;
}

function FrostedBadgeShell({
  idPrefix,
  blurDeviation = 8,
  glowFill,
  glowRect,
  baseRect,
  plateRect,
  glassStartOpacity = 0.65,
  glassEndOpacity = 0.1,
  borderEndOpacity = 0.15,
  className,
  children,
}: FrostedBadgeShellProps) {
  const glowId = `${idPrefix}-glow`;
  const glassId = `${idPrefix}-glass`;
  const borderId = `${idPrefix}-border`;

  return (
    <svg viewBox="0 0 100 100" fill="none" className={className}>
      <defs>
        <filter id={glowId}>
          <feGaussianBlur stdDeviation={blurDeviation} />
        </filter>
        <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={glassStartOpacity} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={glassEndOpacity} />
        </linearGradient>
        <linearGradient id={borderId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={borderEndOpacity} />
        </linearGradient>
      </defs>

      <rect
        x={glowRect.x}
        y={glowRect.y}
        width={glowRect.width}
        height={glowRect.height}
        rx={glowRect.rx}
        fill={glowFill}
        filter={`url(#${glowId})`}
        opacity={glowRect.opacity ?? 0.7}
      />
      <rect
        x={baseRect.x}
        y={baseRect.y}
        width={baseRect.width}
        height={baseRect.height}
        rx={baseRect.rx}
        fill={baseRect.fill}
      />
      <rect
        x={plateRect.x}
        y={plateRect.y}
        width={plateRect.width}
        height={plateRect.height}
        rx={plateRect.rx}
        fill={`url(#${glassId})`}
        stroke={`url(#${borderId})`}
        strokeWidth="1.5"
      />
      {children}
    </svg>
  );
}

export function PdfGlassIcon({ className, isLoading }: ExportIconProps) {
  return (
    <FrostedBadgeShell
      idPrefix="exp-pdf"
      glowFill="#f43f5e"
      glowRect={{ x: 25, y: 25, width: 45, height: 55, rx: 8, opacity: 0.75 }}
      baseRect={{ x: 25, y: 25, width: 45, height: 55, rx: 8, fill: "#e11d48" }}
      plateRect={{ x: 15, y: 15, width: 55, height: 65, rx: 10 }}
      glassStartOpacity={0.7}
      className={className}
    >
      <text
        x="42.5"
        y="48"
        fill="#ffffff"
        fontSize="16"
        fontWeight="900"
        fontFamily="sans-serif"
        textAnchor="middle"
        opacity="0.95"
        style={{ letterSpacing: "2px" }}
      >
        PDF
      </text>
      <path
        d="M70 15 L70 30 C70 33 67 36 64 36 L49 36"
        stroke="url(#exp-pdf-border)"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />
      <rect
        x="30"
        y="60"
        width={isLoading ? "0" : "25"}
        height="4"
        rx="2"
        fill="#ffffff"
        opacity={isLoading ? "1" : "0.8"}
      >
        {isLoading && (
          <animate attributeName="width" values="5;30;5" dur="1.2s" repeatCount="indefinite" />
        )}
      </rect>
      <rect
        x="30"
        y="68"
        width="15"
        height="4"
        rx="2"
        fill="#ffffff"
        opacity={isLoading ? "1" : "0.5"}
      >
        {isLoading && (
          <animate attributeName="width" values="20;5;20" dur="1.2s" repeatCount="indefinite" />
        )}
      </rect>
    </FrostedBadgeShell>
  );
}

export function PrintGlassIcon({ className, isLoading }: ExportIconProps) {
  return (
    <FrostedBadgeShell
      idPrefix="exp-print"
      glowFill="#0ea5e9"
      glowRect={{ x: 15, y: 35, width: 70, height: 40, rx: 16, opacity: 0.6 }}
      baseRect={{ x: 15, y: 45, width: 70, height: 30, rx: 8, fill: "#0284c7" }}
      plateRect={{ x: 25, y: 15, width: 50, height: 45, rx: 6 }}
      glassStartOpacity={0.6}
      className={className}
    >
      <path d="M15 55 L85 55" stroke="#38bdf8" strokeWidth="3" opacity="0.4" />
      <rect x="35" y="28" width={isLoading ? "0" : "30"} height="4" rx="2" fill="#ffffff" opacity="0.8">
        {isLoading && (
          <animate attributeName="width" values="10;30;10" dur="1s" repeatCount="indefinite" />
        )}
      </rect>
      <rect x="35" y="38" width="20" height="4" rx="2" fill="#ffffff" opacity="0.5">
        {isLoading && (
          <animate attributeName="width" values="20;10;20" dur="1s" repeatCount="indefinite" />
        )}
      </rect>
    </FrostedBadgeShell>
  );
}

export function JsonGlassIcon({ className, isLoading }: ExportIconProps) {
  return (
    <FrostedBadgeShell
      idPrefix="exp-json"
      blurDeviation={10}
      glowFill="#f59e0b"
      glowRect={{ x: 25, y: 20, width: 50, height: 50, rx: 12, opacity: 0.6 }}
      baseRect={{ x: 30, y: 25, width: 45, height: 45, rx: 10, fill: "#d97706" }}
      plateRect={{ x: 15, y: 15, width: 55, height: 55, rx: 12 }}
      glassStartOpacity={0.6}
      borderEndOpacity={0.1}
      className={className}
    >
      <text x="42.5" y="52" fill="#ffffff" fontSize="24" fontWeight="900" fontFamily="monospace" textAnchor="middle">
        {"{"}
        {isLoading && <animate attributeName="opacity" values="1;0.2;1" dur="1.5s" repeatCount="indefinite" />}
      </text>
      <text
        x="58"
        y="52"
        fill="#ffffff"
        fontSize="24"
        fontWeight="900"
        fontFamily="monospace"
        textAnchor="middle"
        opacity="0.4"
      >
        {"}"}
        {isLoading && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.5s" repeatCount="indefinite" />}
      </text>
      <text x="42.5" y="64" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" opacity="0.9">
        JSON
      </text>
    </FrostedBadgeShell>
  );
}

export function MarkdownGlassIcon({ className, isLoading }: ExportIconProps) {
  return (
    <FrostedBadgeShell
      idPrefix="exp-md"
      blurDeviation={9}
      glowFill="#6366f1"
      glowRect={{ x: 15, y: 25, width: 60, height: 40, rx: 8, opacity: 0.75 }}
      baseRect={{ x: 20, y: 30, width: 55, height: 40, rx: 8, fill: "#4f46e5" }}
      plateRect={{ x: 10, y: 20, width: 65, height: 45, rx: 8 }}
      glassStartOpacity={0.5}
      glassEndOpacity={0.05}
      borderEndOpacity={0.1}
      className={className}
    >
      <path
        d="M25 35 L25 50 M25 35 L33 43 L41 35 L41 50 M56 35 L56 50 M56 50 L49 43 M56 50 L63 43"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {isLoading && <animate attributeName="stroke-opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite" />}
      </path>
    </FrostedBadgeShell>
  );
}

export function ImageGlassIcon({ className, isLoading }: ExportIconProps) {
  return (
    <FrostedBadgeShell
      idPrefix="exp-img"
      glowFill="#0f766e"
      glowRect={{ x: 20, y: 18, width: 56, height: 64, rx: 10, opacity: 0.62 }}
      baseRect={{ x: 18, y: 16, width: 60, height: 68, rx: 12, fill: "#0f766e" }}
      plateRect={{ x: 12, y: 10, width: 68, height: 74, rx: 14 }}
      glassStartOpacity={0.68}
      glassEndOpacity={0.08}
      borderEndOpacity={0.18}
      className={className}
    >
      <circle cx="35" cy="31" r="5" fill="#ffffff" opacity="0.9" />
      <path
        d="M22 67 L38 49 L48 59 L59 45 L74 67"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.95"
      />
      <path d="M23 70H75" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.28" />
      <rect x="26" y="73" width={isLoading ? "18" : "24"} height="4" rx="2" fill="#ffffff" opacity="0.72">
        {isLoading && <animate attributeName="width" values="14;26;14" dur="1.2s" repeatCount="indefinite" />}
      </rect>
    </FrostedBadgeShell>
  );
}
