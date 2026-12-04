"use client";

import { useRef, useState } from "react";
import { RemoteImage } from "./remote-image";

interface ZoomableImageProps {
  src: string;
  alt: string;
  /** Cuánto se amplía la imagen al pasar el cursor. */
  zoom?: number;
  className?: string;
  imgClassName?: string;
  onZoomChange?: (zoomed: boolean) => void;
}

/**
 * Imagen con lupa: con mouse se amplía al pasar el cursor y sigue su posición;
 * en pantallas táctiles se activa/desactiva con un toque.
 */
export function ZoomableImage({
  src,
  alt,
  zoom = 2.5,
  className = "",
  imgClassName = "",
  onZoomChange,
}: ZoomableImageProps) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const pointerType = useRef<string>("mouse");

  const setZoom = (value: boolean) => {
    setZoomed(value);
    onZoomChange?.(value);
  };

  const updateOrigin = (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`);
  };

  return (
    <div
      className={`relative overflow-hidden select-none ${
        zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
      } ${className}`}
      onPointerDown={(e) => {
        pointerType.current = e.pointerType;
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          updateOrigin(e);
          setZoom(true);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setZoom(false);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || zoomed) updateOrigin(e);
      }}
      onClick={(e) => {
        e.stopPropagation();
        updateOrigin(e);
        // Con mouse el zoom ya es por hover; el clic permite alternarlo.
        setZoom(!zoomed);
      }}
    >
      {/* unoptimized: para la lupa hace falta la resolución original; si se achica, al ampliar se ve borroso */}
      <RemoteImage
        src={src}
        alt={alt}
        fill
        unoptimized
        draggable={false}
        style={{
          transformOrigin: origin,
          transform: zoomed ? `scale(${zoom})` : "scale(1)",
        }}
        className={`transition-transform duration-200 ease-out ${imgClassName}`}
      />
    </div>
  );
}
