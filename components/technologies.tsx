"use client";

import { supabase } from "@/lib/supabaseClient";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Info, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

export function Technologies() {
  const ref = useRef(null);
  const isInView = useInView(ref, {
    once: true,
    margin: "-100px",
  });

  const [technologies, setTechnologies] = useState<Technology[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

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

  // Cerrar la descripción con Escape
  useEffect(() => {
    if (selectedId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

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
            const selectedHere = selected?.type === category.id ? selected : null;
            const panelId = `tech-description-${category.id}`;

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
                        onClick={() => setSelectedId(isSelected ? null : tech.id)}
                        aria-expanded={isSelected}
                        aria-controls={panelId}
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

                <AnimatePresence initial={false}>
                  {selectedHere && (
                    <motion.div
                      key="panel"
                      id={panelId}
                      role="region"
                      aria-label={`Qué es ${selectedHere.name}`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={selectedHere.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2 }}
                          className="relative mt-4 flex gap-4 items-start p-5 bg-card border border-primary/40 rounded-xl"
                        >
                          <img
                            src={selectedHere.image_url}
                            alt=""
                            className="w-12 h-12 object-contain shrink-0"
                          />
                          <div className="pr-8">
                            <h4 className="font-semibold text-foreground mb-1">
                              {selectedHere.name}
                            </h4>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                              {selectedHere.description?.trim() ||
                                "Pronto vas a encontrar acá una breve descripción de esta tecnología."}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedId(null)}
                            aria-label="Cerrar descripción"
                            className="absolute top-3 right-3 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </motion.div>
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
