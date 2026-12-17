/** Se vuelve a montar en cada navegación del panel: da la transición de entrada a cada página. */
export default function PanelTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-out fill-mode-both">{children}</div>;
}
