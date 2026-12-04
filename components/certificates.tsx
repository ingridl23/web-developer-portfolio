"use client";

import { supabase } from "@/lib/supabaseClient";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Award, ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  const track = useTrain ? [...certificates, ...certificates] : certificates;

  const renderCard = (cert: Certificate, key: string) => (
    <button
      key={key}
      onClick={() => setSelected(cert)}
      className="group flex-shrink-0 w-64 text-left bg-card border border-border rounded-xl overflow-hidden hover:border-primary/50 transition-all duration-300 hover:glow-primary"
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
            Hacé clic en un certificado para verlo completo.
          </p>
        </motion.div>

        {certificates.length > 0 && (
          useTrain ? (
            <div className="group/track relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
              <div className="animate-certificate-train group-hover/track:[animation-play-state:paused] flex w-max gap-6">
                {track.map((cert, index) =>
                  renderCard(cert, `${cert.id}-${index}`)
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-6">
              {certificates.map((cert) => renderCard(cert, String(cert.id)))}
            </div>
          )
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-card border border-border rounded-2xl"
            >
              <button
                onClick={() => setSelected(null)}
                aria-label="Cerrar"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-background/80 border border-border text-foreground hover:text-accent transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <ZoomableImage
                src={selected.image_url}
                alt={selected.title}
                zoom={2.2}
                className="w-full h-[65vh] bg-muted"
                imgClassName="object-contain"
              />
              <p className="px-6 pt-3 text-xs text-muted-foreground">
                Pasá el cursor (o tocá) el certificado para ampliarlo y leerlo mejor.
              </p>

              <div className="p-6">
                <div className="flex items-center gap-2 mb-2 text-primary">
                  <Award className="w-5 h-5" />
                  <span className="text-sm font-medium">{selected.issuer}</span>
                </div>

                <h3 className="text-2xl font-bold text-foreground mb-2">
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
    </section>
  );
}
