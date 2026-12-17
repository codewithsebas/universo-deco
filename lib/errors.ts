/** Convierte errores de la base en mensajes seguros para el usuario. */
export function userMessage(error: unknown, fallback = "Ocurrió un error inesperado. Intenta de nuevo."): string {
  const msg =
    typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
      ? error.message
      : "";
  if (msg.startsWith("UD:")) return msg.slice(3);
  if (/duplicate key value.*sku/i.test(msg) || /products_sku_key/.test(msg)) return "Ya existe un producto con esa referencia (SKU).";
  if (/products_slug_key|categories_slug_key/.test(msg)) return "Ya existe un registro con esa URL (slug).";
  if (/product_barcodes_pkey/.test(msg)) return "Ese código de barras ya está asociado a otro producto.";
  if (/coupons_code_key/.test(msg)) return "Ya existe un cupón con ese código.";
  if (/customers_email_key/.test(msg)) return "Ya existe un cliente con ese correo.";
  if (/staff_email_key|already been registered|already exists/i.test(msg)) return "Ya existe un usuario con ese correo.";
  if (/violates foreign key constraint.*products_category_id_fkey/.test(msg) || /update or delete on table "categories"/.test(msg))
    return "La categoría tiene productos asociados. Muévelos antes de eliminarla.";
  if (/update or delete on table "customers"/.test(msg)) return "El cliente tiene pedidos y no se puede eliminar.";
  if (/stock_check|stock >= 0/.test(msg)) return "No hay suficientes unidades disponibles.";
  if (msg) console.error("[db]", msg);
  return fallback;
}

export type ActionResult<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };
