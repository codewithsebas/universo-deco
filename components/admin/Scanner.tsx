"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertTriangle, Camera, CameraOff, Keyboard, Link2, Minus, PackagePlus, PackageSearch, Plus, RefreshCw, ScanBarcode, Usb, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Barcode from "@/components/Barcode";
import { addBarcode } from "@/lib/actions/catalog-admin";
import { adjustStock, lookupCode, recentMovements, searchProducts, type ScannedProduct } from "@/lib/actions/inventory";
import { MOVEMENT_TYPE, formatCOP, formatTime } from "@/lib/format";
import type { MovementType } from "@/lib/database.types";
import { useKeyboardWedge } from "@/hooks/useKeyboardWedge";
import { Panel, Spinner, StatusBadge } from "./ui";

type Mode = "consultar" | "entrada" | "salida" | "asignar";
type CamState = "idle" | "starting" | "active" | "denied" | "unsupported" | "insecure" | "error";
type Movement = { id: number; type: string; quantity: number; stock_after: number; reason: string; created_at: string; name: string };

type DetectorResult = { rawValue: string };
type NativeDetector = { detect: (src: CanvasImageSource) => Promise<DetectorResult[]> };
type NativeDetectorCtor = { new (opts?: { formats?: string[] }): NativeDetector; getSupportedFormats?: () => Promise<string[]> };
const nativeDetector = () => (globalThis as unknown as { BarcodeDetector?: NativeDetectorCtor }).BarcodeDetector;

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "consultar", label: "Consultar", hint: "Muestra ficha, precio y existencias" },
  { id: "entrada", label: "Entrada", hint: "Suma unidades al escanear" },
  { id: "salida", label: "Salida", hint: "Resta unidades al escanear" },
  { id: "asignar", label: "Asociar código", hint: "Vincula un código nuevo a un producto" },
];

/** Pitido corto de confirmación (sin archivos de audio). */
function beep(ok: boolean) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = ok ? 1250 : 320;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    osc.onended = () => ctx.close();
  } catch {}
  navigator.vibrate?.(ok ? 40 : [60, 40, 60]);
}

export default function Scanner({ canAdjustIn, canAssign }: { canAdjustIn: boolean; canAssign: boolean }) {
  const [mode, setMode] = useState<Mode>("consultar");
  const [code, setCode] = useState("");
  const [qty, setQty] = useState("1");
  const [reason, setReason] = useState("");
  const [product, setProduct] = useState<ScannedProduct | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [flash, setFlash] = useState(0);
  const [busy, startBusy] = useTransition();
  const [moves, setMoves] = useState<Movement[]>([]);
  const [cam, setCam] = useState<CamState>("idle");
  const [camError, setCamError] = useState("");
  const [engine, setEngine] = useState<"nativo" | "zxing" | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [assignTerm, setAssignTerm] = useState("");
  const [assignHits, setAssignHits] = useState<{ id: string; name: string; sku: string; stock: number; price: number; image: string | null }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastScan = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const modeRef = useRef(mode);

  const allowedModes = MODES.filter((m) => (m.id === "entrada" ? canAdjustIn : m.id === "asignar" ? canAssign : true));

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const loadMoves = useCallback(async () => {
    const res = await recentMovements();
    if (res.ok) setMoves(res.data);
  }, []);
  useEffect(() => {
    let alive = true;
    recentMovements().then((res) => {
      if (alive && res.ok) setMoves(res.data);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleCode = useCallback(
    (raw: string) => {
      const c = raw.trim().replace(/\s+/g, "");
      if (!c) return;
      const now = Date.now();
      // Evita registrar dos veces la misma lectura de cámara.
      if (lastScan.current.code === c && now - lastScan.current.at < 1800) return;
      lastScan.current = { code: c, at: now };
      setCode("");
      startBusy(async () => {
        const res = await lookupCode(c);
        if (!res.ok) {
          setMessage({ ok: false, text: res.error });
          beep(false);
          return;
        }
        if (!res.data) {
          setProduct(null);
          setUnknown(c);
          setMessage({ ok: false, text: `El código ${c} no está asociado a ningún producto.` });
          beep(false);
          return;
        }
        const p = res.data;
        setUnknown(null);
        const m = modeRef.current;
        if (m === "entrada" || m === "salida") {
          const n = Math.max(1, Number(qty) || 1);
          const adj = await adjustStock({ productId: p.id, type: m, quantity: n, reason: reason || (m === "entrada" ? "Entrada por escáner" : "Salida por escáner") });
          if (!adj.ok) {
            setProduct(p);
            setMessage({ ok: false, text: adj.error });
            beep(false);
            return;
          }
          setProduct({ ...p, stock: adj.data.stockAfter });
          setMessage({ ok: true, text: `${m === "entrada" ? "Entrada" : "Salida"} de ${n} ${n === 1 ? "unidad" : "unidades"}: ${adj.data.stockBefore} → ${adj.data.stockAfter}` });
          loadMoves();
        } else {
          setProduct(p);
          setMessage({ ok: true, text: p.matchedBy === "sku" ? "Encontrado por referencia (SKU)." : "Producto encontrado." });
        }
        setFlash((f) => f + 1);
        beep(true);
      });
    },
    [qty, reason, loadMoves],
  );

  const handleCodeRef = useRef(handleCode);
  useEffect(() => {
    handleCodeRef.current = handleCode;
  }, [handleCode]);

  // Lectores USB en modo teclado cuando el foco no está en un campo.
  useKeyboardWedge(handleCode);

  // ---------- Cámara ----------
  const stopRef = useRef<(() => void) | null>(null);
  const stopCamera = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setCam((s) => (s === "active" || s === "starting" ? "idle" : s));
  }, []);
  useEffect(() => () => stopRef.current?.(), []);

  const startCamera = useCallback(
    async (selected?: string) => {
      setCamError("");
      if (!window.isSecureContext) return setCam("insecure");
      if (!navigator.mediaDevices?.getUserMedia) return setCam("unsupported");
      stopRef.current?.();
      setCam("starting");
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: selected ? { deviceId: { exact: selected } } : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      };
      try {
        const Native = nativeDetector();
        const supported = Native?.getSupportedFormats ? await Native.getSupportedFormats() : [];
        const video = videoRef.current;
        if (!video) return;

        if (Native && supported.length) {
          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          video.srcObject = stream;
          await video.play();
          const detector = new Native({ formats: FORMATS.filter((f) => supported.includes(f)) });
          let stopped = false;
          const tick = async () => {
            if (stopped) return;
            try {
              if (video.readyState >= 2) {
                const found = await detector.detect(video);
                if (found[0]?.rawValue) handleCodeRef.current(found[0].rawValue);
              }
            } catch {}
            setTimeout(tick, 180);
          };
          tick();
          stopRef.current = () => {
            stopped = true;
            stream.getTracks().forEach((t) => t.stop());
            video.srcObject = null;
          };
          setEngine("nativo");
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 150, delayBetweenScanSuccess: 900 });
          const controls = await reader.decodeFromConstraints(constraints, video, (result) => {
            if (result) handleCodeRef.current(result.getText());
          });
          stopRef.current = () => controls.stop();
          setEngine("zxing");
        }
        setCam("active");
        const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        setDevices(list);
      } catch (e) {
        const name = e instanceof DOMException ? e.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") setCam("denied");
        else if (name === "NotFoundError" || name === "OverconstrainedError") {
          setCam("error");
          setCamError("No se encontró una cámara disponible en este dispositivo.");
        } else if (name === "NotReadableError") {
          setCam("error");
          setCamError("La cámara está siendo usada por otra aplicación.");
        } else {
          setCam("error");
          setCamError("No se pudo iniciar la cámara.");
        }
      }
    },
    [],
  );

  const quickAdjust = (delta: 1 | -1) => {
    if (!product) return;
    startBusy(async () => {
      const res = await adjustStock({ productId: product.id, type: delta > 0 ? "entrada" : "salida", quantity: 1, reason: delta > 0 ? "Ajuste rápido +1 (escáner)" : "Ajuste rápido −1 (escáner)" });
      if (!res.ok) return void toast.error(res.error);
      setProduct({ ...product, stock: res.data.stockAfter });
      setFlash((f) => f + 1);
      loadMoves();
    });
  };

  useEffect(() => {
    if (!unknown) return;
    const t = setTimeout(async () => {
      const res = await searchProducts(assignTerm);
      if (res.ok) setAssignHits(res.data);
    }, 200);
    return () => clearTimeout(t);
  }, [assignTerm, unknown]);

  const assign = (productId: string, name: string) => {
    if (!unknown) return;
    startBusy(async () => {
      const res = await addBarcode({ productId, code: unknown });
      if (!res.ok) return void toast.error(res.error);
      toast.success(`Código ${unknown} asociado a ${name}`);
      const c = unknown;
      setUnknown(null);
      setAssignTerm("");
      lastScan.current = { code: "", at: 0 };
      handleCode(c);
    });
  };

  const camOn = cam === "active" || cam === "starting";
  const low = product ? product.stock <= product.lowStockThreshold : false;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
      <div className="space-y-6">
        <Panel>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-sand p-1.5 sm:grid-cols-4" role="radiogroup" aria-label="Modo del escáner">
            {allowedModes.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => {
                  setMode(m.id);
                  inputRef.current?.focus();
                }}
                className={`press rounded-xl px-2 py-2.5 text-sm font-medium ${mode === m.id ? "bg-ink text-white shadow" : "text-ink/70 hover:text-ink"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-muted">{MODES.find((m) => m.id === mode)?.hint}</p>

          {(mode === "entrada" || mode === "salida") && (
            <div className="animate-fade-in mt-4 grid grid-cols-[110px_1fr] gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sc-qty">Cantidad</Label>
                <Input id="sc-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 5))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sc-reason">Motivo (opcional)</Label>
                <Input id="sc-reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder={mode === "entrada" ? "Factura proveedor #123" : "Traslado, daño, muestra…"} />
              </div>
            </div>
          )}

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              lastScan.current = { code: "", at: 0 };
              handleCode(code);
            }}
          >
            <div className="relative flex-1">
              <ScanBarcode className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-gold" />
              <Input
                ref={inputRef}
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Escanea o escribe el código y presiona Enter"
                aria-label="Código de barras"
                className="h-12 pl-11 font-mono tracking-wider"
                autoComplete="off"
              />
              {busy && <Spinner className="absolute right-4 top-4 text-gold" />}
            </div>
            <Button type="submit" className="h-12" disabled={busy || !code.trim()}>Buscar</Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-12"
              aria-label={camOn ? "Apagar cámara" : "Escanear con la cámara"}
              onClick={() => (camOn ? stopCamera() : startCamera(deviceId || undefined))}
            >
              {camOn ? <CameraOff /> : <Camera />}
            </Button>
          </form>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><Usb className="size-3.5" /> Lector USB listo</span>
            <span className="inline-flex items-center gap-1"><Keyboard className="size-3.5" /> Entrada manual</span>
            <span className="inline-flex items-center gap-1"><Camera className="size-3.5" /> Cámara {engine ? `(${engine === "nativo" ? "detector nativo" : "ZXing"})` : ""}</span>
          </div>

          {cam === "denied" && (
            <div className="animate-fade-in mt-4 flex gap-3 rounded-xl bg-danger/10 p-3 text-sm text-danger" role="alert">
              <AlertTriangle className="size-5 shrink-0" />
              <span>Bloqueaste el acceso a la cámara. Actívalo en los permisos del navegador (icono junto a la dirección) y vuelve a intentarlo. Mientras tanto puedes usar el lector USB o escribir el código.</span>
            </div>
          )}
          {cam === "insecure" && (
            <p className="mt-4 rounded-xl bg-gold-soft/40 p-3 text-sm text-gold-dark" role="alert">La cámara solo funciona en una conexión segura (HTTPS o localhost). Usa el lector USB o escribe el código.</p>
          )}
          {cam === "unsupported" && (
            <p className="mt-4 rounded-xl bg-gold-soft/40 p-3 text-sm text-gold-dark" role="alert">Este navegador no permite usar la cámara. Usa el lector USB o escribe el código.</p>
          )}
          {cam === "error" && <p className="mt-4 rounded-xl bg-danger/10 p-3 text-sm text-danger" role="alert">{camError}</p>}

          <div className={`relative mt-4 overflow-hidden rounded-2xl bg-ink transition-all duration-300 ${camOn ? "aspect-video opacity-100" : "h-0 opacity-0"}`}>
            <video ref={videoRef} playsInline muted className="size-full object-cover" />
            {cam === "starting" && (
              <div className="absolute inset-0 grid place-items-center text-sm text-white/80">
                <span className="flex items-center gap-2"><Spinner /> Solicitando permiso de cámara…</span>
              </div>
            )}
            {cam === "active" && (
              <>
                <div className="pointer-events-none absolute inset-x-[12%] inset-y-[22%] rounded-xl border-2 border-white/70">
                  <span className="animate-scan absolute inset-x-2 h-0.5 bg-gold shadow-[0_0_12px_#b9823a]" />
                </div>
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-ink/70 px-3 py-1 text-xs text-white">Centra el código en el recuadro</span>
                  {devices.length > 1 && (
                    <select
                      value={deviceId}
                      onChange={(e) => {
                        setDeviceId(e.target.value);
                        startCamera(e.target.value || undefined);
                      }}
                      aria-label="Cámara"
                      className="max-w-44 rounded-full bg-paper/95 px-3 py-1 text-xs outline-none"
                    >
                      <option value="">Cámara trasera</option>
                      {devices.map((d, i) => (
                        <option key={d.deviceId} value={d.deviceId}>{d.label || `Cámara ${i + 1}`}</option>
                      ))}
                    </select>
                  )}
                </div>
                <button onClick={stopCamera} className="press absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-paper/90" aria-label="Cerrar cámara"><X className="size-4" /></button>
              </>
            )}
          </div>

          {message && (
            <div key={flash} className={`animate-fade-in mt-4 rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`} role="status" aria-live="polite">
              {message.text}
            </div>
          )}

          {product ? (
            <div key={`p-${flash}`} className="animate-flash-ok mt-4 grid gap-4 rounded-2xl border border-line p-4 sm:grid-cols-[140px_1fr]">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-sand">
                {product.image && <Image src={product.image} alt={product.name} fill sizes="140px" className="object-cover" />}
              </div>
              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  {product.category} · Ref. {product.sku}
                  {!product.isActive && <StatusBadge tone="muted">Oculto en la tienda</StatusBadge>}
                </div>
                <Link href={`/panel/productos/${product.id}`} className="font-serif text-2xl leading-tight hover:text-gold-dark">{product.name}</Link>
                <div className="mt-1 font-semibold">{formatCOP(product.price)}</div>
                <div className="mt-auto flex flex-wrap items-end gap-4 pt-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-muted">Existencias</div>
                    <div className={`font-serif text-4xl tabular-nums ${product.stock === 0 ? "text-danger" : low ? "text-gold-dark" : ""}`}>{product.stock}</div>
                  </div>
                  <div className="flex items-center rounded-full border border-line">
                    <button className="press grid size-10 place-items-center rounded-full disabled:opacity-30" onClick={() => quickAdjust(-1)} disabled={busy || product.stock === 0} aria-label="Restar una unidad"><Minus className="size-4" /></button>
                    {canAdjustIn && <button className="press grid size-10 place-items-center rounded-full disabled:opacity-30" onClick={() => quickAdjust(1)} disabled={busy} aria-label="Sumar una unidad"><Plus className="size-4" /></button>}
                  </div>
                  {low && <StatusBadge tone={product.stock === 0 ? "danger" : "warn"}>{product.stock === 0 ? "Agotado" : "Stock bajo"}</StatusBadge>}
                </div>
                {product.codes[0] && /^\d{13}$/.test(product.codes[0]) && <Barcode value={product.codes[0]} height={26} className="mt-3 h-10 w-auto self-start" />}
              </div>
            </div>
          ) : unknown ? (
            <div className="animate-fade-in mt-4 rounded-2xl border border-dashed border-danger/40 p-4">
              <div className="flex items-center gap-2 text-sm">
                <PackageSearch className="size-5 text-danger" /> Código no registrado: <span className="font-mono font-medium">{unknown}</span>
              </div>
              {canAssign ? (
                <>
                  <p className="mt-3 text-sm text-muted">Asócialo a un producto existente o crea uno nuevo con este código.</p>
                  <Input className="mt-3" placeholder="Buscar producto por nombre o SKU" value={assignTerm} onChange={(e) => setAssignTerm(e.target.value)} />
                  <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                    {assignHits.map((h) => (
                      <li key={h.id}>
                        <button type="button" disabled={busy} onClick={() => assign(h.id, h.name)} className="press flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm hover:bg-blush">
                          <Link2 className="size-4 text-gold" />
                          <span className="min-w-0 flex-1 truncate">{h.name}</span>
                          <span className="text-xs text-muted">{h.sku}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href={`/panel/productos/nuevo?codigo=${encodeURIComponent(unknown)}`}><PackagePlus /> Crear producto con este código</Link>
                  </Button>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">Pide a bodega o a un administrador que lo asocie a un producto.</p>
              )}
            </div>
          ) : (
            <div className="mt-4 grid place-items-center rounded-2xl border border-dashed border-line py-12 text-center text-sm text-muted">
              <ScanBarcode className="mb-3 size-10 text-gold/70" />
              Esperando un código…
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Últimos movimientos"
        className="h-fit"
        bodyClassName=""
        actions={<Button variant="ghost" size="icon-sm" onClick={loadMoves} aria-label="Actualizar"><RefreshCw /></Button>}
      >
        {moves.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted">Sin movimientos recientes.</p>
        ) : (
          <ul className="divide-y divide-line">
            {moves.map((m) => (
              <li key={m.id} className="animate-fade-in flex items-center gap-3 px-5 py-2.5 text-sm">
                <span className="w-16 shrink-0 font-mono text-[11px] text-muted">{formatTime(m.created_at)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{m.name}</span>
                  <span className="block truncate text-xs text-muted">{MOVEMENT_TYPE[m.type as MovementType] ?? m.type} · {m.reason}</span>
                </span>
                <span className={`shrink-0 text-sm font-medium tabular-nums ${m.quantity > 0 ? "text-success" : "text-danger"}`}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span>
                <span className="w-14 shrink-0 text-right text-xs text-muted">Quedan {m.stock_after}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
