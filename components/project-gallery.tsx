"use client";

import type { ProjectImage } from "@/lib/projectImages";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { RemoteImage } from "./remote-image";
import { ZoomableImage } from "./zoomable-image";

const CARD_AUTOPLAY_MS = 4000;
const LIGHTBOX_AUTOPLAY_MS = 5000;

export function useAutoplay(enabled: boolean, ms: number, next: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(next, ms);
    return () => clearInterval(id);
  }, [enabled, ms, next]);
}

/* -------------------------------------------------------------------------- */
/*                     Carrusel dentro de la tarjeta del proyecto              */
/* -------------------------------------------------------------------------- */

interface CarouselProps {
  images: ProjectImage[];
  title: string;
  onOpen: (index: number) => void;
}

export function ProjectImageCarousel({ images, title, onOpen }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const count = images.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count]);

  // Pasa sola, y se pausa mientras el cursor está encima.
  useAutoplay(count > 1 && !hovered, CARD_AUTOPLAY_MS, next);

  if (count === 0) {
    return <div className="h-48 bg-muted" />;
  }

  return (
    <div
      className="group/carousel relative h-48 overflow-hidden bg-muted"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.button
          key={images[index].url}
          type="button"
          onClick={() => onOpen(index)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0 w-full h-full cursor-zoom-in"
          aria-label={`Ver detalles de ${title}`}
        >
          <RemoteImage
            src={images[index].url}
            alt={`${title} - imagen ${index + 1}`}
            fill
            sizes="(min-width: 1024px) 384px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/carousel:scale-110"
          />
        </motion.button>
      </AnimatePresence>

      <div className="pointer-events-none absolute top-2 right-2 p-1.5 rounded-full bg-background/70 text-foreground opacity-0 group-hover/carousel:opacity-100 transition-opacity">
        <Expand className="w-4 h-4" />
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Imagen anterior"
            className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/70 text-foreground opacity-0 group-hover/carousel:opacity-100 focus:opacity-100 transition-opacity hover:bg-background"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Imagen siguiente"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-background/70 text-foreground opacity-0 group-hover/carousel:opacity-100 focus:opacity-100 transition-opacity hover:bg-background"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.map((img, i) => (
              <button
                key={img.url}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`Ir a la imagen ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === index ? "w-5 bg-primary" : "w-2 bg-white/60 hover:bg-white"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                    Vista ampliada (lightbox) de las imágenes                */
/* -------------------------------------------------------------------------- */

interface LightboxProps {
  images: ProjectImage[];
  startIndex: number;
  title: string;
  onClose: () => void;
}

export function ImageLightbox({ images, startIndex, title, onClose }: LightboxProps) {
  const [index, setIndex] = useState(startIndex);
  const [playing, setPlaying] = useState(images.length > 1);
  const [zoomed, setZoomed] = useState(false);
  const count = images.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count]);

  // Avanza solo mientras no se esté usando la lupa.
  useAutoplay(playing && !zoomed && count > 1, LIGHTBOX_AUTOPLAY_MS, next);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [next, prev]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-110 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Imágenes de ${title}`}
    >
      <div
        className="w-full max-w-5xl flex items-center justify-between mb-3 text-sm text-muted-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="font-medium text-foreground truncate">{title}</span>
        <div className="flex items-center gap-2">
          {count > 1 && (
            <>
              <span>
                {index + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pausar" : "Reproducir"}
                className="p-2 rounded-full bg-card border border-border text-foreground hover:text-primary transition-colors"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-full bg-card border border-border text-foreground hover:text-accent transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="relative w-full max-w-5xl h-[70vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={images[index].url}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full rounded-xl border border-border bg-card overflow-hidden"
          >
            <ZoomableImage
              src={images[index].url}
              alt={`${title} - imagen ${index + 1}`}
              className="w-full h-full"
              imgClassName="object-contain"
              onZoomChange={setZoomed}
            />
          </motion.div>
        </AnimatePresence>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Imagen anterior"
              className="absolute left-2 md:-left-14 top-1/2 -translate-y-1/2 p-2 rounded-full bg-card/90 border border-border text-foreground hover:text-primary transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Imagen siguiente"
              className="absolute right-2 md:-right-14 top-1/2 -translate-y-1/2 p-2 rounded-full bg-card/90 border border-border text-foreground hover:text-primary transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      <p className="mt-2 text-xs text-muted-foreground" onClick={(e) => e.stopPropagation()}>
        Pasá el cursor (o tocá) la imagen para ampliarla
      </p>

      {count > 1 && (
        <div
          className="mt-3 flex gap-2 overflow-x-auto max-w-5xl pb-1"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver imagen ${i + 1}`}
              className={`relative shrink-0 w-20 h-14 rounded-md overflow-hidden border-2 transition-all ${
                i === index ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <RemoteImage src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
