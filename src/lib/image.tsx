import { CSSProperties, forwardRef, ImgHTMLAttributes } from "react";

type ImageLikeSource = string | { src: string };

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: ImageLikeSource;
  fill?: boolean;
  priority?: boolean;
};

const Image = forwardRef<HTMLImageElement, Props>(function Image(
  { src, alt, fill, style, priority, fetchPriority, ...rest },
  ref
) {
  const resolvedSrc = typeof src === "string" ? src : src.src;
  const resolvedFetchPriority = fetchPriority ?? (priority ? "high" : undefined);
  const fetchPriorityAttr = resolvedFetchPriority
    ? ({ fetchpriority: resolvedFetchPriority } as Record<string, string>)
    : {};
  const mergedStyle: CSSProperties = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style
      }
    : style || {};

  return (
    <img
      ref={ref}
      src={resolvedSrc}
      alt={alt || ""}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={mergedStyle}
      {...fetchPriorityAttr}
      {...rest}
    />
  );
});

export default Image;
