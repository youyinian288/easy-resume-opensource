import { BRAND } from "@/config/brand";
import Image from "@/shared/components/AppImage";

const SMALL_ICON_THRESHOLD = 64;
const SMALL_ICON_SRC = "/icon-96.webp";
const FULL_ICON_SRC = "/icon.png";

export interface BrandMarkProps {
  size?: number;
  className?: string;
  onClick?: () => void;
}

export default function BrandMark({
  size = 100,
  className = "",
  onClick,
}: BrandMarkProps) {
  const src = size <= SMALL_ICON_THRESHOLD ? SMALL_ICON_SRC : FULL_ICON_SRC;
  return (
    <Image
      src={src}
      alt={`${BRAND.name.en} Logo`}
      width={size}
      height={size}
      className={className}
      onClick={onClick}
      priority={size >= SMALL_ICON_THRESHOLD}
    />
  );
}
