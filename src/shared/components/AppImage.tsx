import { forwardRef, type CSSProperties, type ImgHTMLAttributes } from "react";

type AssetSrc = string | { src: string };

type AppImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: AssetSrc;
  fill?: boolean;
  priority?: boolean;
};

const AppImage = forwardRef<HTMLImageElement, AppImageProps>(function AppImage(
  { src, alt, fill, style, priority, ...rest },
  ref
) {
  const url = typeof src === "string" ? src : src.src;
  const computedStyle: CSSProperties = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style,
      }
    : style || {};

  return (
    <img
      ref={ref}
      src={url}
      alt={alt || ""}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      style={computedStyle}
      {...rest}
    />
  );
});

export default AppImage;
