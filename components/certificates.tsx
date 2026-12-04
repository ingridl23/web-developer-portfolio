"use client";

import { supabase } from "@/lib/supabaseClient";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Award, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Portal } from "./portal";
import { ZoomableImage } from "./zoomable-image";

interface Certificate {
  id: number;
  title: string;
  issuer: string;
  description: string;
  issue_date: string;
  credential_url: string;
  image_url: string;
  created_at: string;
}

// Con pocos certificados el loop del carrusel se nota como una simple duplicación,
// así que por debajo de este umbral se muestra una grilla estática en su lugar.
const MIN_FOR_TRAIN = 6;
// Velocidad del avance automático (px por segundo)
const AUTO_SPEED = 40;
// Tiempo que el carrusel queda quieto después de que alguien lo mueve a mano
const RESUME_DELAY_MS = 3000;

/**
 * Carrusel infinito: avanza solo, pero también se puede mover con las flechas,
 * deslizando (touch / trackpad) o con la rueda. La pista se repite 3 veces y la
 * posición se mantiene en la copia del medio, así siempre hay lugar para moverse
 * hacia ambos lados sin que se note el salto.
 */
function CertificateTrain<T extends { id: number }>({
  items,
  renderCard,
  paused,
}: {
  items: T[];
  renderCard: (item: T, key: string) => React.ReactNode;
  paused: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const hovered = useRef(false);
  const pausedRef = useRef(paused);
  const pausedUntil = useRef(0);
  const pos = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const measure = () => {
    const children = trackRef.current?.children;
    if (!children || children.length < items.length + 1) return { loop: 0, step: 0 };
    const first = children[0] as HTMLElement;
    const second = children[1] as HTMLElement;
    const loopStart = children[items.length] as HTMLElement;
    return {
      loop: loopStart.offsetLeft - first.offsetLeft,
      step: second.offsetLeft - first.offsetLeft,
    };
  };

  // Lleva la posición a la copia del medio (el contenido es idéntico, no se ve el salto)
  const normalize = (value: number, loop: number) => {
    if (loop <= 0) return value;
    while (value >= 2 * loop) value -= loop;
    while (value < loop) value += loop;
    return value;
  };

  const holdAuto = () => {
    pausedUntil.current = performance.now() + RESUME_DELAY_MS;
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { loop } = measure();
    pos.current = loop;
    el.scrollLeft = loop;

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;

      const { loop } = measure();
      const settled = now > pausedUntil.current;
      const auto = !reduceMotion && !hovered.current && !pausedRef.current && settled;

      if (auto) {
        pos.current += AUTO_SPEED * dt;
      } else {
        pos.current = el.scrollLeft;
      }

      // Solo se reacomoda cuando nadie lo está moviendo, para no cortar un scroll suave
      if (settled) {
        const normalized = normalize(pos.current, loop);
        if (auto || normalized !== pos.current) {
          pos.current = normalized;
          el.scrollLeft = normalized;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const go = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    holdAuto();
    const { loop, step } = measure();
    // Reacomodar antes de moverse, así nunca se llega al borde de la pista
    el.scrollLeft = normalize(el.scrollLeft, loop);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const track = [...items, ...items, ...items];

  return (
    <div
      className="relative"
      onMouseEnter={() => (hovered.current = true)}
      onMouseLeave={() => (hovered.current = false)}
    >
      <div
        ref={scrollerRef}
        className="no-scrollbar w-full overflow-x-auto mask-[linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]"
        onPointerDown={holdAuto}
        onWheel={holdAuto}
        onTouchStart={holdAuto}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        tabIndex={0}
        role="region"
        aria-label="Carrusel de certificados (usá las flechas para avanzar)"
      >
        <div ref={trackRef} className="flex w-max gap-6 py-2">
          {track.map((item, index) => renderCard(item, `${item.id}-${index}`))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Certificado anterior"
        className="absolute left-0 md:-left-5 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-card/90 border border-border text-foreground shadow-lg hover:text-primary hover:border-primary/50 transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Certificado siguiente"
        className="absolute right-0 md:-right-5 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-card/90 border border-border text-foreground shadow-lg hover:text-primary hover:border-primary/50 transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}

export function Certificates() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [selected, setSelected] = useState<Certificate | null>(null);

  useEffect(() => {
    const fetchCertificates = async () => {
      const { data, error } = await supabase
        .from("certificates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.log("ERROR FETCH:", error);
      } else {
        setCertificates(data || []);
      }
    };

    fetchCertificates();
  }, []);

  // Cerrar con Escape y bloquear el scroll de fondo mientras el modal está abierto.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  const useTrain = certificates.length >= MIN_FOR_TRAIN;

  const renderCard = (cert: Certificate, key: string) => (
    <button
      key={key}
      onClick={() => setSelected(cert)}
      className="group shrink-0 w-64 text-left bg-card border border-border rounded-xl overflow-hidden hover:border-primary/50 transition-all duration-300 hover:glow-primary"
    >
      <div className="h-40 overflow-hidden bg-muted">
        <img
          src={cert.image_url}
          alt={cert.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
        />
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-foreground truncate">
          {cert.title}
        </h3>
        <p className="text-sm text-muted-foreground truncate">
          {cert.issuer}
        </p>
      </div>
    </button>
  );

  return (
    <section id="certificates" className="py-20 px-4 relative overflow-hidden">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary to-primary">
              Certificados
            </span>
          </h2>

          <div className="w-24 h-1 bg-gradient-to-r from-secondary to-primary mx-auto rounded-full" />

          <p className="text-muted-foreground mt-6 max-w-2xl mx-auto">
            Usá las flechas o deslizá para recorrerlos, y hacé clic en un certificado para verlo completo.
          </p>
        </motion.div>

        {certificates.length > 0 && (
          useTrain ? (
            <CertificateTrain
              items={certificates}
              renderCard={renderCard}
              paused={selected !== null}
            />
          ) : (
            <div className="flex flex-wrap justify-center gap-6">
              {certificates.map((cert) => renderCard(cert, String(cert.id)))}
            </div>
          )
        )}
      </div>

      <Portal>
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-100 flex items-center justify-center bg-background/90 backdrop-blur-sm p-3 md:p-6"
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
          >
            {/* Cerrar: fijo en la esquina de la pantalla, siempre visible */}
            <button
              onClick={() => setSelected(null)}
              aria-label="Cerrar"
              className="fixed top-3 right-3 md:top-5 md:right-5 z-10 p-2.5 rounded-full bg-card border border-border text-foreground shadow-lg hover:text-accent hover:border-accent/50 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl h-[88vh] flex flex-col md:flex-row bg-card border border-border rounded-2xl overflow-hidden"
            >
              {/* Imagen: ocupa todo el espacio disponible; la lupa queda dentro del recuadro */}
              <div className="relative flex-1 min-h-0 min-w-0 bg-muted">
                <ZoomableImage
                  src={selected.image_url}
                  alt={selected.title}
                  zoom={2.2}
                  className="w-full h-full"
                  imgClassName="object-contain"
                />
                <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 text-xs text-muted-foreground whitespace-nowrap">
                  Pasá el cursor (o tocá) para ampliar
                </p>
              </div>

              <div className="shrink-0 max-h-[35%] md:max-h-none md:w-80 overflow-y-auto border-t md:border-t-0 md:border-l border-border p-5 md:p-6">
                <div className="flex items-center gap-2 mb-2 text-primary">
                  <Award className="w-5 h-5" />
                  <span className="text-sm font-medium">{selected.issuer}</span>
                </div>

                <h3 className="text-xl md:text-2xl font-bold text-foreground mb-2">
                  {selected.title}
                </h3>

                {selected.issue_date && (
                  <p className="text-sm text-muted-foreground mb-4">
                    {new Date(selected.issue_date).toLocaleDateString("es-ES", {
                      year: "numeric",
                      month: "long",
                    })}
                  </p>
                )}

                {selected.description && (
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    {selected.description}
                  </p>
                )}

                {selected.credential_url && (
                  <a
                    href={selected.credential_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Ver credencial
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </section>
  );
}
