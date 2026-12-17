/** Fotos decorativas de la portada (Unsplash, licencia libre). Las de productos viven en la base. */
export function photo(id: string, w = 1200) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
}
