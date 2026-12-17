import type { CSSProperties, ImgHTMLAttributes } from "react";

type StaticImage = { src: string; width: number; height: number };
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> & {
  src: string | StaticImage;
  width?: number | `${number}`;
  height?: number | `${number}`;
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  placeholder?: string;
  blurDataURL?: string;
  unoptimized?: boolean;
};

/** Hand-in version of next/image: the original picture file, without resizing. */
export default function Image({ src, width, height, fill, priority, quality, placeholder, blurDataURL, unoptimized, style, loading, decoding, alt, ...rest }: Props) {
  void quality; void placeholder; void blurDataURL; void unoptimized;
  const file = typeof src === "string" ? { src, width: undefined, height: undefined } : src;
  const layout: CSSProperties = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : {};
  // eslint-disable-next-line @next/next/no-img-element -- this replaces next/image: without a server the files are shown as they are
  return <img {...rest} alt={alt ?? ""} src={file.src}
    width={fill ? undefined : width ?? file.width} height={fill ? undefined : height ?? file.height}
    loading={priority ? "eager" : loading ?? "lazy"} decoding={decoding ?? "async"}
    style={{ color: "transparent", ...layout, ...style }} />;
}
