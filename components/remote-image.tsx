import Image, { type ImageProps } from "next/image";

type RemoteImageProps = Omit<ImageProps, "src"> & { src: string };

/**
 * next/image para las imágenes del storage de Supabase: las sirve redimensionadas
 * y en formatos livianos (AVIF/WebP). Los SVG (típicos en logos de tecnologías)
 * se dejan sin optimizar porque Next no los procesa.
 */
export function RemoteImage({ src, unoptimized, alt, ...props }: RemoteImageProps) {
  const isSvg = /\.svg(\?|$)/i.test(src);
  return <Image src={src} alt={alt} unoptimized={unoptimized || isSvg} {...props} />;
}
