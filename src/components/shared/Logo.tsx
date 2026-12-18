import React from "react";
import Image from "@/lib/image";
import { BRAND } from "@/config/brand";

interface LogoProps {
  size?: number;
  className?: string;
  onClick?: () => void;
  priority?: boolean;
}

/**
 * The authored icon is 512×512 (~171 KB). Rendering it at 40–48 px wastes
 * ~166 KB on first paint, so small instances use the 96 px WebP derivative
 * (covers 2× DPR) and only large instances keep the PNG.
 */
const COMPACT_LOGO_SRC = "/icon-96.webp";
const COMPACT_LOGO_MAX_SIZE = 64;

const Logo: React.FC<LogoProps> = ({
  size = 100,
  className = "",
  onClick,
  priority,
}) => {
  return (
    <Image
      src={size <= COMPACT_LOGO_MAX_SIZE ? COMPACT_LOGO_SRC : "/icon.png"}
      alt={`${BRAND.name.en} Logo`}
      width={size}
      height={size}
      className={className}
      onClick={onClick}
      priority={priority ?? size >= 64}
    />
  );
};

export default Logo;
