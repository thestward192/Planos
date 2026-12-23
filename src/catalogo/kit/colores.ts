export const TELAS: Record<string, string> = {
  coral: '#c8402c',
  esmeralda: '#0d6b57',
  hueso: '#d8cfbf',
  noche: '#23282c',
};

const ATARDECER = ['#ff5638', '#16b8a6'] as const;
const LUCES: Record<string, readonly [string, string]> = {
  atardecer: ATARDECER,
  tropical: ['#ffb02e', '#e8347a'],
  hielo: ['#e9f4ff', '#3f8cff'],
};

export const coloresDeLuces = (nombre: string | undefined) => LUCES[nombre ?? ''] ?? ATARDECER;
