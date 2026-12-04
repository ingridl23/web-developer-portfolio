// Lectura del contenido público del portfolio, del lado del servidor y cacheada.
// La página se prerenderiza con estos datos (bueno para SEO y velocidad) y el
// admin refresca la caché al guardar cambios (ver app/actions/revalidate.ts).
import type { Project } from "@/lib/projectImages";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";

export const PORTFOLIO_CACHE_TAG = "portfolio";

export interface Technology {
  id: number;
  name: string;
  image_url: string;
  type: string;
  description: string | null;
}

export interface Certificate {
  id: number;
  title: string;
  issuer: string;
  description: string;
  issue_date: string;
  credential_url: string;
  image_url: string;
  created_at: string;
}

function getPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

async function fetchTable<T>(table: string): Promise<T[]> {
  "use cache";
  cacheTag(PORTFOLIO_CACHE_TAG);

  try {
    const { data, error } = await getPublicClient()
      .from(table)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    cacheLife("hours");
    return (data ?? []) as T[];
  } catch (error) {
    console.error(`Error leyendo "${table}" de Supabase:`, error);
    // Si Supabase falla, se reintenta pronto en lugar de dejar la sección vacía por horas
    cacheLife("minutes");
    return [];
  }
}

export const getProjects = () => fetchTable<Project>("projects");
export const getTechnologies = () => fetchTable<Technology>("technologies");
export const getCertificates = () => fetchTable<Certificate>("certificates");
