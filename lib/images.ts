import "server-only";
import { env } from "@/lib/env";

/** Fotos decorativas de la portada (Unsplash, licencia libre). Las de productos viven en la base. */
export function photo(id: string, w = 1200) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}

/** Fotos reales del local (perfil de Google del negocio), guardadas en Supabase Storage. */
export function storePhoto(name: string) {
  return `${env().SUPABASE_URL}/storage/v1/object/public/productos/google/${name}.jpg`;
}
