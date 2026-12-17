"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Barcode as BarcodeIcon, ImagePlus, Link2, Plus, Trash2, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import Barcode from "@/components/Barcode";
import {
  addBarcode, deleteProduct, generateBarcode, removeBarcode, saveProduct, uploadProductImage, type ProductInput,
} from "@/lib/actions/catalog-admin";
import { formatCOP, slugify } from "@/lib/format";
import type { Color, Spec } from "@/lib/types";
import { FieldError, Panel, Spinner } from "./ui";
import { Choice } from "./Choice";
import { ConfirmAction } from "./ConfirmAction";

export type ProductFormValue = {
  id?: string;
  name: string;
  slug: string;
  category_id: string;
  price: string;
  compare_at_price: string;
  cost: string;
  badge: "" | "Nuevo" | "Más vendido" | "Oferta";
  short_description: string;
  description: string;
  colors: Color[];
  sizes: string[];
  specs: Spec[];
  dimensions: string;
  images: string[];
  sku: string;
  low_stock_threshold: string;
  is_active: boolean;
  featured: boolean;
  initial_stock: string;
  barcodes: string[];
  stock?: number;
};


export default function ProductForm({ initial, categories, readOnly }: { initial: ProductFormValue; categories: { id: string; name: string }[]; readOnly: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, startSave] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [newSize, setNewSize] = useState("");
  const [newCode, setNewCode] = useState("");
  const [codeBusy, startCode] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(v.id);

  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((s) => ({ ...s, [k]: val }));
  const margin = v.cost && v.price ? Math.round((1 - Number(v.cost) / Number(v.price)) * 100) : null;

  const submit = () => {
    const payload: ProductInput = {
      id: v.id,
      name: v.name,
      slug: v.slug,
      category_id: v.category_id,
      price: v.price,
      compare_at_price: v.compare_at_price,
      cost: v.cost,
      badge: v.badge || null,
      short_description: v.short_description,
      description: v.description,
      colors: v.colors,
      sizes: v.sizes,
      specs: v.specs.filter((s) => s.label.trim() && s.value.trim()),
      dimensions: v.dimensions,
      images: v.images,
      sku: v.sku,
      low_stock_threshold: v.low_stock_threshold,
      is_active: v.is_active,
      featured: v.featured,
      initial_stock: isEdit ? 0 : v.initial_stock || 0,
      barcodes: isEdit ? [] : v.barcodes,
    };
    startSave(async () => {
      const res = await saveProduct(payload);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      setErrors({});
      toast.success(isEdit ? "Producto actualizado" : "Producto creado");
      if (!isEdit) router.push(`/panel/productos/${res.data.id}`);
      else router.refresh();
    });
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    for (const file of Array.from(files).slice(0, 10 - v.images.length)) {
      const fd = new FormData();
      fd.set("file", file);
      const res = await uploadProductImage(fd);
      if (res.ok) setV((s) => ({ ...s, images: [...s.images, res.data.url] }));
      else toast.error(res.error);
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const moveImage = (i: number, d: -1 | 1) =>
    setV((s) => {
      const imgs = [...s.images];
      const j = i + d;
      if (j < 0 || j >= imgs.length) return s;
      [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
      return { ...s, images: imgs };
    });

  const addCode = (code: string) => {
    const c = code.trim();
    if (!c) return;
    if (!isEdit) {
      if (!v.barcodes.includes(c)) set("barcodes", [...v.barcodes, c]);
      setNewCode("");
      return;
    }
    startCode(async () => {
      const res = await addBarcode({ productId: v.id!, code: c });
      if (!res.ok) return void toast.error(res.error);
      set("barcodes", [...v.barcodes, c]);
      setNewCode("");
      toast.success("Código asociado");
    });
  };

  const dropCode = (code: string) => {
    if (!isEdit) return set("barcodes", v.barcodes.filter((b) => b !== code));
    startCode(async () => {
      const res = await removeBarcode(code);
      if (!res.ok) return void toast.error(res.error);
      set("barcodes", v.barcodes.filter((b) => b !== code));
      toast.success("Código eliminado");
    });
  };

  const field = (name: keyof ProductFormValue & string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        value={String(v[name] ?? "")}
        onChange={(e) => set(name, e.target.value as never)}
        aria-invalid={Boolean(errors[name])}
        disabled={readOnly}
        {...props}
      />
      <FieldError message={errors[name]} />
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!readOnly) submit();
      }}
      className="grid gap-6 xl:grid-cols-[1.6fr_1fr]"
    >
      <div className="space-y-6">
        <Panel title="Información">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("name", "Nombre", { placeholder: "Sala Esquinera Perla" })}</div>
            {field("sku", "Referencia (SKU)", { placeholder: "UD-SAL-ARE-3P", className: "uppercase" })}
            <div className="space-y-1.5">
              <Label htmlFor="category_id">Categoría</Label>
              <Choice
                id="category_id"
                value={v.category_id}
                disabled={readOnly}
                invalid={Boolean(errors.category_id)}
                onChange={(val) => set("category_id", val)}
                placeholder="Elige una categoría"
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
              <FieldError message={errors.category_id} />
            </div>
            <div className="sm:col-span-2">
              {field("slug", "URL del producto", { placeholder: slugify(v.name) || "se-genera-del-nombre" })}
              <p className="mt-1 text-xs text-muted">/producto/{slugify(v.slug || v.name) || "…"}</p>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="short">Descripción corta</Label>
              <Input id="short" maxLength={200} value={v.short_description} disabled={readOnly} onChange={(e) => set("short_description", e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea id="description" rows={5} value={v.description} disabled={readOnly} onChange={(e) => set("description", e.target.value)} />
            </div>
            <div className="sm:col-span-2">{field("dimensions", "Medidas", { placeholder: "Ancho 220 cm · Fondo 90 cm · Alto 85 cm" })}</div>
          </div>
        </Panel>

        <Panel
          title="Imágenes"
          description="La primera es la principal. JPG, PNG, WebP o AVIF de hasta 5 MB."
          actions={
            !readOnly && (
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading || v.images.length >= 10}>
                {uploading ? <Spinner /> : <ImagePlus />} Subir
              </Button>
            )
          }
        >
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => upload(e.target.files)} />
          {v.images.length === 0 ? (
            <Button
              type="button"
              variant="outline"
              disabled={readOnly}
              onClick={() => fileRef.current?.click()}
              className="group/drop h-auto w-full flex-col rounded-2xl border-2 border-dashed py-10 font-normal text-muted shadow-none hover:border-ink/40 hover:bg-cream hover:text-ink"
            >
              <ImagePlus className="size-7! transition-transform duration-300 group-hover/drop:-translate-y-0.5 group-hover/drop:scale-110" /> Agrega fotos del producto
            </Button>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {v.images.map((src, i) => (
                <li key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-sand">
                  <Image src={src} alt="" fill sizes="160px" className="object-cover" />
                  {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white">Principal</span>}
                  {!readOnly && (
                    <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <div className="flex gap-1">
                        <Button type="button" variant="secondary" size="icon-xs" onClick={() => moveImage(i, -1)} className="size-7 bg-paper/95 hover:bg-paper" aria-label="Mover antes"><ArrowUp className="size-3.5 -rotate-90" /></Button>
                        <Button type="button" variant="secondary" size="icon-xs" onClick={() => moveImage(i, 1)} className="size-7 bg-paper/95 hover:bg-paper" aria-label="Mover después"><ArrowDown className="size-3.5 -rotate-90" /></Button>
                      </div>
                      <Button type="button" variant="secondary" size="icon-xs" onClick={() => set("images", v.images.filter((x) => x !== src))} className="size-7 bg-paper/95 text-danger hover:bg-paper" aria-label="Quitar imagen"><Trash2 className="size-3.5" /></Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!readOnly && (
            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <Input className="pl-9" placeholder="O pega la URL de una imagen (https://…)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  try {
                    const u = new URL(imageUrl.trim());
                    if (u.protocol !== "https:") throw new Error();
                    set("images", [...v.images, u.toString()]);
                    setImageUrl("");
                  } catch {
                    toast.error("Escribe una URL https válida");
                  }
                }}
              >
                Agregar
              </Button>
            </div>
          )}
          <FieldError message={errors.images} />
        </Panel>

        <Panel title="Variantes y ficha técnica">
          <div className="space-y-5">
            <div>
              <Label>Colores</Label>
              <div className="mt-2 space-y-2">
                {v.colors.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="color" value={c.hex} disabled={readOnly} aria-label="Color" onChange={(e) => set("colors", v.colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="size-10 cursor-pointer rounded-xl border border-line bg-paper p-1" />
                    <Input value={c.name} disabled={readOnly} placeholder="Nombre del color" onChange={(e) => set("colors", v.colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                    {!readOnly && <Button type="button" variant="ghost" size="icon" aria-label="Quitar color" onClick={() => set("colors", v.colors.filter((_, j) => j !== i))}><X /></Button>}
                  </div>
                ))}
                {!readOnly && <Button type="button" variant="outline" size="sm" onClick={() => set("colors", [...v.colors, { name: "", hex: "#c9b08c" }])}><Plus /> Color</Button>}
              </div>
            </div>
            <div>
              <Label>Tamaños</Label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {v.sizes.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-full border border-line bg-cream py-1 pl-3 pr-1 text-sm">
                    {s}
                    {!readOnly && <Button type="button" variant="ghost" size="icon-xs" aria-label={`Quitar ${s}`} onClick={() => set("sizes", v.sizes.filter((x) => x !== s))} className="size-5"><X className="size-3" /></Button>}
                  </span>
                ))}
                {!readOnly && (
                  <Input
                    className="h-8 w-40"
                    placeholder="Agregar y Enter"
                    value={newSize}
                    onChange={(e) => setNewSize(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const s = newSize.trim();
                        if (s && !v.sizes.includes(s)) set("sizes", [...v.sizes, s]);
                        setNewSize("");
                      }
                    }}
                  />
                )}
              </div>
            </div>
            <div>
              <Label>Especificaciones</Label>
              <div className="mt-2 space-y-2">
                {v.specs.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2">
                    <Input value={s.label} disabled={readOnly} placeholder="Material" onChange={(e) => set("specs", v.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                    <Input value={s.value} disabled={readOnly} placeholder="Roble macizo" onChange={(e) => set("specs", v.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                    {!readOnly && <Button type="button" variant="ghost" size="icon" aria-label="Quitar especificación" onClick={() => set("specs", v.specs.filter((_, j) => j !== i))}><X /></Button>}
                  </div>
                ))}
                {!readOnly && <Button type="button" variant="outline" size="sm" onClick={() => set("specs", [...v.specs, { label: "", value: "" }])}><Plus /> Especificación</Button>}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Publicación">
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-medium">Visible en la tienda</span>
                <span className="text-xs text-muted">Los productos ocultos no se pueden comprar.</span>
              </span>
              <Switch checked={v.is_active} disabled={readOnly} onCheckedChange={(c) => set("is_active", c)} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-medium">Destacado</span>
                <span className="text-xs text-muted">Aparece en la portada.</span>
              </span>
              <Switch checked={v.featured} disabled={readOnly} onCheckedChange={(c) => set("featured", c)} />
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="badge">Etiqueta</Label>
              <Choice<ProductFormValue["badge"]>
                id="badge"
                value={v.badge}
                disabled={readOnly}
                onChange={(val) => set("badge", val)}
                options={[
                  { value: "", label: "Sin etiqueta" },
                  { value: "Nuevo", label: "Nuevo" },
                  { value: "Más vendido", label: "Más vendido" },
                  { value: "Oferta", label: "Oferta" },
                ]}
              />
            </div>
          </div>
        </Panel>

        <Panel title="Precio">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            {field("price", "Precio de venta (COP)", { inputMode: "numeric", placeholder: "3890000" })}
            {field("compare_at_price", "Precio anterior (oferta)", { inputMode: "numeric", placeholder: "Opcional" })}
            {field("cost", "Costo (privado)", { inputMode: "numeric", placeholder: "Opcional" })}
            <div className="rounded-xl bg-cream p-3 text-xs text-muted">
              {v.price ? <div>Precio: <span className="font-medium text-ink">{formatCOP(Number(v.price) || 0)}</span></div> : "Escribe el precio sin puntos."}
              {margin !== null && Number.isFinite(margin) && <div className="mt-1">Margen: <span className="font-medium text-ink">{margin}%</span></div>}
            </div>
          </div>
        </Panel>

        <Panel title="Inventario">
          <div className="space-y-4">
            {isEdit ? (
              <div className="flex items-end justify-between rounded-xl bg-cream p-4">
                <div>
                  <div className="text-xs text-muted">Existencias</div>
                  <div className="font-serif text-3xl">{v.stock}</div>
                </div>
                <Link href={`/panel/inventario?producto=${v.id}`} className="text-sm text-gold-dark hover:underline">
                  Ajustar en Inventario →
                </Link>
              </div>
            ) : (
              field("initial_stock", "Existencias iniciales", { inputMode: "numeric", placeholder: "0" })
            )}
            {field("low_stock_threshold", "Alerta de stock bajo en", { inputMode: "numeric" })}
          </div>
        </Panel>

        <Panel title="Códigos de barras" description="Un producto puede tener varios códigos (proveedor, interno).">
          <ul className="space-y-3">
            {v.barcodes.map((code) => (
              <li key={code} className="flex items-center gap-3 rounded-xl border border-line p-2">
                {/^\d{13}$/.test(code) ? <Barcode value={code} height={28} className="h-10 w-auto" /> : <BarcodeIcon className="mx-2 size-5 text-gold" />}
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{code}</span>
                {!readOnly && (
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Quitar ${code}`} disabled={codeBusy} onClick={() => dropCode(code)}>
                    <X />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {!readOnly && (
            <div className="mt-3 flex gap-2">
              <Input
                placeholder="Escanea o escribe un código"
                className="font-mono"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCode(newCode);
                  }
                }}
              />
              <Button type="button" variant="outline" disabled={codeBusy || !newCode.trim()} onClick={() => addCode(newCode)}>
                {codeBusy ? <Spinner /> : "Agregar"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Generar código interno EAN-13"
                aria-label="Generar código interno"
                disabled={codeBusy}
                onClick={() =>
                  startCode(async () => {
                    const res = await generateBarcode();
                    if (res.ok) setNewCode(res.data.code);
                    else toast.error(res.error);
                  })
                }
              >
                <Wand2 />
              </Button>
            </div>
          )}
        </Panel>

        {!readOnly && (
          <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper/95 p-3 shadow-[0_20px_50px_-30px_rgba(40,25,10,.5)] backdrop-blur">
            {isEdit ? (
              <ConfirmAction
                trigger={<Button type="button" variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger"><Trash2 /> Eliminar</Button>}
                title="¿Eliminar este producto?"
                description="Si el producto ya tiene ventas se ocultará de la tienda para conservar el historial. Si no, se eliminará definitivamente con sus movimientos de inventario."
                confirmLabel="Eliminar"
                action={() => deleteProduct(v.id!)}
                success={(d: { archived: boolean }) => (d.archived ? "El producto tiene ventas: quedó oculto" : "Producto eliminado")}
                redirectTo="/panel/productos"
              />
            ) : (
              <span />
            )}
            <Button type="submit" disabled={saving} className="min-w-40">
              {saving && <Spinner />} {isEdit ? "Guardar cambios" : "Crear producto"}
            </Button>
          </div>
        )}
      </div>
    </form>
  );
}
