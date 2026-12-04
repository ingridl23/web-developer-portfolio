// Datos generales del sitio, usados en metadata, sitemap, robots y JSON-LD.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://web-developer-portfolio-vert.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "Ingrid Ledesma | Desarrolladora Full Stack";

export const SITE_DESCRIPTION =
  "Portfolio profesional de Ingrid Ledesma, desarrolladora Full Stack: proyectos web modernos y escalables, stack tecnológico, certificaciones y contacto.";
