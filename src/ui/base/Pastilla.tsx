export const RIEL = 'relative grid auto-cols-fr grid-flow-col rounded-xl bg-relleno p-0.5';
export const SEGMENTO = 'relative min-h-11 rounded-[10px] px-3 -outline-offset-2';

/** Fondo de la opción activa, que se desliza. Lo comparten Segmentado y Pestanas. */
export function Pastilla({ activa, total }: { activa: number; total: number }) {
  if (activa < 0) return null;
  return (
    <span
      aria-hidden
      className="absolute inset-y-0.5 left-0.5 rounded-[10px] bg-pastilla shadow-sm transition-transform duration-300 ease-suave"
      style={{
        width: `calc((100% - 4px) / ${String(total)})`,
        transform: `translateX(${String(activa * 100)}%)`,
      }}
    />
  );
}
