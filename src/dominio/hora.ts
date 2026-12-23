/** 21.5 → "21:30", como lo usa un campo de hora del navegador. */
export function horaATexto(hora: number): string {
  const minutos = Math.round(hora * 60) % 1440;
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(Math.floor(minutos / 60))}:${dos(minutos % 60)}`;
}

/** "21:30" → 21.5. Null si está incompleta. */
export function textoAHora(texto: string): number | null {
  const partes = /^(\d{1,2}):(\d{2})/.exec(texto);
  return partes ? Number(partes[1]) + Number(partes[2]) / 60 : null;
}
