"use server";

import { PORTFOLIO_CACHE_TAG } from "@/lib/portfolioData";
import { createClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";

/**
 * Lo llama el admin después de crear / editar / borrar contenido, para que el
 * sitio público muestre el cambio en el acto en lugar de esperar a que venza la caché.
 * Solo funciona si el token pertenece a la cuenta admin (función is_admin() en Supabase).
 */
export async function refreshPortfolio(accessToken: string): Promise<{ ok: boolean }> {
  if (typeof accessToken !== "string" || accessToken.length === 0) {
    return { ok: false };
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    }
  );

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) {
    return { ok: false };
  }

  updateTag(PORTFOLIO_CACHE_TAG);
  return { ok: true };
}
