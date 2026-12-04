export interface ProjectImage {
  url: string;
  path: string;
}

export interface Project {
  id: number;
  title: string;
  description: string;
  image_url: string;
  image_path: string;
  images: ProjectImage[] | null;
  github_url: string;
  demo_url: string;
  created_at: string;
}

/**
 * Devuelve la lista de imágenes de un proyecto.
 * Los proyectos creados antes de soportar varias imágenes solo tienen
 * image_url / image_path, así que se usan como única imagen.
 */
export function getProjectImages(
  project: Pick<Project, "images" | "image_url" | "image_path">
): ProjectImage[] {
  if (Array.isArray(project.images) && project.images.length > 0) {
    return project.images.filter((img) => img && img.url);
  }
  if (project.image_url) {
    return [{ url: project.image_url, path: project.image_path }];
  }
  return [];
}

/** Nombre de archivo único y seguro para subir al storage. */
export function buildStorageFileName(file: File): string {
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "img";
  return `${Date.now()}-${crypto.randomUUID()}.${ext}`;
}
