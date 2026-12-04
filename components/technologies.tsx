"use client";

import { supabase } from "@/lib/supabaseClient";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Info, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Portal } from "./portal";

const categories = [
  { id: "frontend", label: "Frontend" },
  { id: "backend", label: "Backend" },
  { id: "database", label: "Bases de Datos" },
  { id: "tools", label: "Herramientas" },
];

interface Technology {
  id: number;
  name: string;
  image_url: string;
  type: string;
  description: string | null;
}

// Medidas del globo de descripción
const POPOVER_MAX_WIDTH = 320;
const VIEWPORT_MARGIN = 12;
const GAP = 12;
// Alto de la barra de navegación fija, para no quedar debajo de ella
const NAV_HEIGHT = 80;

interface PopoverPosition {
  left: number;
  width: number;
  placement: "above" | "below";
  /** distancia desde arriba (si va abajo) o desde abajo del viewport (si va arriba) */
  offset: number;
  arrowLeft: number;
}

export function Technologies() {
  const ref = useRef(null);
  const isInView = useInView(ref, {
    once: true,
    margin: "-100px",
  });

  const [technologies, setTechnologies] = useState<Technology[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchTechnologies = async () => {
      const { data, error } = await supabase
        .from("technologies")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.log(error);
      } else {
        setTechnologies(data || []);
      }
    };

    fetchTechnologies();
  }, []);

  const close = useCallback(() => {
    setSelectedId(null);
    setPosition(null);
  }, []);

  // Calcula dónde poner el globo: pegado a la tecnología, arriba si entra, si no abajo,
  // y siempre dentro de la pantalla.
  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_MAX_WIDTH, vw - VIEWPORT_MARGIN * 2);
    const height = popoverRef.current?.offsetHeight ?? 180;

    const center = rect.left + rect.width / 2;
    const left = Math.min(
      Math.max(center - width / 2, VIEWPORT_MARGIN),
      vw - width - VIEWPORT_MARGIN
    );

    const spaceAbove = rect.top - NAV_HEIGHT;
    const spaceBelow = vh - rect.bottom;
    const placement: "above" | "below" =
      spaceAbove >= height + GAP || spaceAbove > spaceBelow ? "above" : "below";

    setPosition({
      left,
      width,
      placement,
      offset: placement === "above" ? vh - rect.top + GAP : rect.bottom + GAP,
      arrowLeft: Math.min(Math.max(center - left, 20), width - 20),
    });
  }, []);

  // Recalcular después de que el globo se dibuja (para usar su alto real)
  useLayoutEffect(() => {
    if (selectedId !== null) updatePosition();
  }, [selectedId, updatePosition]);

  // Mientras está abierto: seguir a la tarjeta al hacer scroll o cambiar el tamaño,
  // cerrar con Escape o tocando afuera.
  useEffect(() => {
    if (selectedId === null) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        anchorRef.current?.focus();
        close();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest?.("[data-tech-button]")) return;
      close();
    };

    window.addEventListener("scroll", updatePosition, { passive: true, capture: true });
    window.addEventListener("resize", updatePosition);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("scroll", updatePosition, { capture: true });
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [selectedId, updatePosition, close]);

  const handleSelect = (tech: Technology, button: HTMLButtonElement) => {
    if (selectedId === tech.id) {
      close();
      return;
    }
    anchorRef.current = button;
    setSelectedId(tech.id);
  };

  const selected = technologies.find((t) => t.id === selectedId) ?? null;

  return (
    <section id="technologies" className="py-20 px-4 relative">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            <span className="text-transparent bg-clip-text bg-linear-to-r from-accent to-primary">
              Tecnologías
            </span>
          </h2>

          <div className="w-24 h-1 bg-linear-to-r from-accent to-primary mx-auto rounded-full" />

          <p className="text-muted-foreground mt-6 max-w-2xl mx-auto">
            Mi stack tecnológico incluye herramientas modernas y eficientes
            para crear aplicaciones de alta calidad.
          </p>
          <p className="text-sm text-muted-foreground mt-2 flex items-center justify-center gap-1.5">
            <Info className="w-4 h-4 text-primary" />
            Hacé clic en una tecnología para ver qué es.
          </p>
        </motion.div>

        <div className="space-y-14">
          {categories.map((category, catIndex) => {
            const techs = technologies.filter((tech) => tech.type === category.id);
            if (techs.length === 0) return null;

            return (
              <motion.div key={category.id}>
                <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center gap-3">
                  <span className="w-8 h-1 bg-linear-to-r from-primary to-secondary rounded-full" />
                  {category.label}
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {techs.map((tech, index) => {
                    const isSelected = tech.id === selectedId;
                    return (
                      <motion.button
                        key={tech.id}
                        type="button"
                        data-tech-button
                        onClick={(e) => handleSelect(tech, e.currentTarget)}
                        aria-expanded={isSelected}
                        aria-controls={isSelected ? "tech-popover" : undefined}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={isInView ? { opacity: 1, scale: 1 } : {}}
                        transition={{
                          duration: 0.4,
                          delay: catIndex * 0.1 + index * 0.05,
                        }}
                        whileHover={{ y: -5, scale: 1.05 }}
                        className="group text-left"
                      >
                        <div
                          className={`flex flex-col items-center gap-3 p-4 bg-card border rounded-xl transition-all duration-300 ${
                            isSelected
                              ? "border-primary ring-1 ring-primary glow-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <img
                            src={tech.image_url}
                            alt={tech.name}
                            className="w-12 h-12 object-contain"
                          />

                          <span className="text-sm font-medium text-foreground text-center">
                            {tech.name}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Globo con la descripción, pegado a la tecnología elegida */}
      <Portal>
        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.id}
              ref={popoverRef}
              id="tech-popover"
              role="dialog"
              aria-label={`Qué es ${selected.name}`}
              initial={{ opacity: 0, y: position?.placement === "below" ? -6 : 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              style={{
                position: "fixed",
                left: position?.left ?? 0,
                width: position?.width ?? POPOVER_MAX_WIDTH,
                ...(position?.placement === "below"
                  ? { top: position.offset }
                  : { bottom: position?.offset ?? 0 }),
                // Hasta medir la posición real, no se muestra (evita un parpadeo)
                visibility: position ? "visible" : "hidden",
              }}
              className="z-100 p-4 bg-card border border-primary/50 rounded-xl shadow-2xl shadow-black/50"
            >
              {/* Flechita que apunta a la tecnología */}
              <span
                aria-hidden="true"
                style={{ left: (position?.arrowLeft ?? 20) - 6 }}
                className={`absolute w-3 h-3 rotate-45 bg-card border-primary/50 ${
                  position?.placement === "below"
                    ? "-top-1.5 border-l border-t"
                    : "-bottom-1.5 border-r border-b"
                }`}
              />

              <div className="flex gap-3 items-start">
                <img
                  src={selected.image_url}
                  alt=""
                  className="w-10 h-10 object-contain shrink-0"
                />
                <div className="pr-6 min-w-0">
                  <h4 className="font-semibold text-foreground mb-1">{selected.name}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {selected.description?.trim() ||
                      "Pronto vas a encontrar acá una breve descripción de esta tecnología."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={close}
                aria-label="Cerrar descripción"
                className="absolute top-2 right-2 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </section>
  );
}
