"use client";

import { getProjectImages, type Project, type ProjectImage } from "@/lib/projectImages";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Expand,
  Images,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ImageLightbox, useAutoplay } from "./project-gallery";
import { RemoteImage } from "./remote-image";

const BOOK_AUTOPLAY_MS = 5000;
const OPEN_DURATION = 0.7;

/* -------------------------------------------------------------------------- */
/*                                 Utilidades                                 */
/* -------------------------------------------------------------------------- */

const WIDE_QUERY = "(min-width: 768px)";

function useIsWide() {
  // El libro solo se monta en el navegador (al hacer clic), así que se puede leer window acá
  const [isWide, setIsWide] = useState(
    () => typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const update = () => setIsWide(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isWide;
}

function formatDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("es-ES", { year: "numeric", month: "long" });
}

const faceStyle: React.CSSProperties = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

/* -------------------------------------------------------------------------- */
/*                        Página izquierda: las imágenes                       */
/* -------------------------------------------------------------------------- */

function BookGallery({
  images,
  title,
  onExpand,
}: {
  images: ProjectImage[];
  title: string;
  onExpand: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const count = images.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count]);

  useAutoplay(count > 1 && !hovered, BOOK_AUTOPLAY_MS, next);

  if (count === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
        Este proyecto no tiene imágenes
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col gap-3 p-4 md:p-6"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden bg-muted group/gallery">
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={images[index].url}
            type="button"
            onClick={() => onExpand(index)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 w-full h-full cursor-zoom-in"
            aria-label={`Ampliar imagen ${index + 1} de ${count}`}
          >
            <RemoteImage
              src={images[index].url}
              alt={`${title} - imagen ${index + 1}`}
              fill
              sizes="(min-width: 768px) 576px, 100vw"
              className="object-contain"
            />
          </motion.button>
        </AnimatePresence>

        <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-background/80 text-xs text-foreground">
          <Expand className="w-3.5 h-3.5" />
          Ampliar
        </span>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Imagen anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 text-foreground hover:text-primary transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Imagen siguiente"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 text-foreground hover:text-primary transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-background/80 text-xs text-foreground">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar shrink-0">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver imagen ${i + 1}`}
              className={`relative shrink-0 w-16 h-12 rounded-md overflow-hidden border-2 transition-all ${
                i === index ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <RemoteImage src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                     Página derecha: la información                          */
/* -------------------------------------------------------------------------- */

function BookInfo({ project, imageCount }: { project: Project; imageCount: number }) {
  const date = formatDate(project.created_at);

  return (
    <div className="w-full h-full flex flex-col p-5 md:p-8">
      <div className="flex items-center gap-2 text-primary text-xs font-medium uppercase tracking-wider mb-3">
        <BookOpen className="w-4 h-4" />
        Proyecto
      </div>

      <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-3 pr-8">
        {project.title}
      </h3>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-5">
        {date && (
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {date}
          </span>
        )}
        {imageCount > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Images className="w-3.5 h-3.5" />
            {imageCount} {imageCount === 1 ? "imagen" : "imágenes"}
          </span>
        )}
      </div>

      <div className="w-12 h-0.5 bg-linear-to-r from-primary to-secondary rounded-full mb-5" />

      {/* La descripción completa; si es larga, scrollea dentro de la página */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        <p className="text-sm md:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
          {project.description}
        </p>
      </div>

      {(project.demo_url || project.github_url) && (
        <div className="flex gap-3 pt-5 mt-5 border-t border-border shrink-0">
          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Ver demo
            </a>
          )}
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium text-foreground hover:border-primary/50 hover:text-primary transition-colors"
            >
              <Code2 className="w-4 h-4" />
              Ver código
            </a>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  El libro                                   */
/* -------------------------------------------------------------------------- */

// Las animaciones se coordinan con variantes: "closed" al entrar/salir y "open" abierto.
const overlayVariants: Variants = {
  closed: { opacity: 0, transition: { duration: 0.2, delay: OPEN_DURATION * 0.8 } },
  open: { opacity: 1, transition: { duration: 0.2 } },
};

// Libro cerrado: corrido a la izquierda para que la tapa quede centrada.
const bookVariants: Variants = {
  closed: { x: "-25%", scale: 0.92, transition: { duration: OPEN_DURATION * 0.6, delay: OPEN_DURATION * 0.4 } },
  open: { x: "0%", scale: 1, transition: { duration: OPEN_DURATION * 0.6, delay: 0.15 } },
};

// La tapa gira desde el lomo y queda como página izquierda.
const coverVariants: Variants = {
  closed: { rotateY: 0, transition: { duration: OPEN_DURATION, ease: [0.65, 0, 0.35, 1] } },
  open: { rotateY: -180, transition: { duration: OPEN_DURATION, ease: [0.65, 0, 0.35, 1], delay: 0.25 } },
};

// Celular: una sola hoja que gira desde el borde izquierdo.
const pageVariants: Variants = {
  closed: { rotateY: -95, opacity: 0, transition: { duration: OPEN_DURATION * 0.7 } },
  open: { rotateY: 0, opacity: 1, transition: { duration: OPEN_DURATION * 0.8, ease: [0.22, 1, 0.36, 1] } },
};

interface ProjectBookProps {
  project: Project;
  onClose: () => void;
}

export function ProjectBook({ project, onClose }: ProjectBookProps) {
  const images = getProjectImages(project);
  const isWide = useIsWide();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Escape cierra el libro (si el visor de imágenes está abierto, cierra solo ese)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lightboxIndex === null) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, onClose]);

  // Bloquear el scroll de la página mientras el libro está abierto
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const gallery = (
    <BookGallery images={images} title={project.title} onExpand={setLightboxIndex} />
  );
  const info = <BookInfo project={project} imageCount={images.length} />;

  return (
    <>
      <motion.div
        variants={overlayVariants}
        initial="closed"
        animate="open"
        exit="closed"
        className="fixed inset-0 z-100 flex items-center justify-center bg-background/90 backdrop-blur-sm p-3 md:p-8"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar proyecto"
          className="fixed top-3 right-3 md:top-5 md:right-5 z-10 p-2.5 rounded-full bg-card border border-border text-foreground shadow-lg hover:text-accent hover:border-accent/50 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {isWide ? (
          /* --------------------------- Libro de dos páginas --------------------------- */
          <motion.div
            variants={bookVariants}
            className="relative w-full max-w-6xl h-[min(85vh,720px)]"
            style={{ perspective: 2200 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Página derecha (queda debajo de la tapa hasta que se abre) */}
            <div className="absolute right-0 top-0 w-1/2 h-full bg-card border border-border rounded-r-2xl overflow-hidden shadow-2xl">
              <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-black/40 to-transparent" />
              {info}
            </div>

            {/* Tapa: de frente es la portada, del dorso es la página izquierda */}
            <motion.div
              variants={coverVariants}
              className="absolute right-0 top-0 w-1/2 h-full z-10"
              style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
            >
              {/* Frente: portada */}
              <div
                className="absolute inset-0 rounded-r-2xl overflow-hidden border border-border bg-card shadow-2xl"
                style={faceStyle}
              >
                {images[0] && (
                  <RemoteImage
                    src={images[0].url}
                    alt=""
                    fill
                    sizes="576px"
                    className="object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent" />
                <div className="absolute inset-y-0 left-0 w-3 bg-linear-to-r from-black/50 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-8">
                  <p className="text-primary text-xs font-medium uppercase tracking-wider mb-2">
                    Proyecto
                  </p>
                  <h3 className="text-3xl font-bold text-foreground">{project.title}</h3>
                </div>
              </div>

              {/* Dorso: página izquierda con las imágenes */}
              <div
                className="absolute inset-0 rounded-l-2xl overflow-hidden border border-border bg-card"
                style={{ ...faceStyle, transform: "rotateY(180deg)" }}
              >
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-black/40 to-transparent z-10" />
                {gallery}
              </div>
            </motion.div>
          </motion.div>
        ) : (
          /* ------------------------------ Celular: una hoja ------------------------------ */
          <div className="w-full h-[88vh]" style={{ perspective: 1600 }}>
            <motion.div
              variants={pageVariants}
              className="w-full h-full flex flex-col bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
              style={{ transformOrigin: "left center" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-[42%] shrink-0 border-b border-border">{gallery}</div>
              <div className="flex-1 min-h-0">{info}</div>
            </motion.div>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {lightboxIndex !== null && (
          <ImageLightbox
            images={images}
            startIndex={lightboxIndex}
            title={project.title}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
