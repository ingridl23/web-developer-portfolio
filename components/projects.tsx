"use client";

import { supabase } from "@/lib/supabaseClient";
import { getProjectImages, type Project } from "@/lib/projectImages";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { BookOpen, Code2, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Portal } from "./portal";
import { ProjectBook } from "./project-book";
import { ProjectImageCarousel } from "./project-gallery";

export function Projects() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const [projects, setProjects] = useState<Project[]>([]);
  const [openProject, setOpenProject] = useState<Project | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.log("ERROR FETCH:", error);
      } else {
        setProjects(data || []);
      }
    };

    fetchProjects();
  }, []);

  const closeBook = useCallback(() => setOpenProject(null), []);

  return (
    <section id="projects" className="py-20 px-4 relative">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Mis Proyectos
          </h2>
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-1.5">
            <BookOpen className="w-4 h-4 text-primary" />
            Hacé clic en un proyecto para ver todos sus detalles.
          </p>
        </motion.div>

        {/* auto-rows-fr: todas las filas (y por lo tanto todas las tarjetas) miden lo mismo */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 auto-rows-fr gap-8">
          {projects.map((project) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 50 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              className="group relative h-full"
            >
              <div
                role="button"
                tabIndex={0}
                aria-label={`Ver detalles de ${project.title}`}
                onClick={() => setOpenProject(project)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenProject(project);
                  }
                }}
                className="relative h-full flex flex-col bg-card border border-border rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:border-primary/50 hover:-translate-y-1 hover:glow-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {/* Imágenes */}
                <ProjectImageCarousel
                  images={getProjectImages(project)}
                  title={project.title}
                  onOpen={() => setOpenProject(project)}
                />

                {/* Contenido */}
                <div className="flex-1 flex flex-col p-6">
                  <h3 className="text-xl font-bold mb-2 line-clamp-1" title={project.title}>
                    {project.title}
                  </h3>

                  <p className="text-sm text-muted-foreground mb-2 line-clamp-3">
                    {project.description}
                  </p>

                  <span className="text-xs font-medium text-primary mb-4 inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <BookOpen className="w-3.5 h-3.5" />
                    Ver más
                  </span>

                  {/* Botones: siempre pegados abajo */}
                  {(project.demo_url || project.github_url) && (
                    <div className="flex gap-4 mt-auto">
                      {project.demo_url && (
                        <a
                          href={project.demo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Demo
                        </a>
                      )}

                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border rounded-lg text-sm"
                        >
                          <Code2 className="w-4 h-4" />
                          Código
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Portal>
        <AnimatePresence>
          {openProject && (
            <ProjectBook key={openProject.id} project={openProject} onClose={closeBook} />
          )}
        </AnimatePresence>
      </Portal>
    </section>
  );
}
