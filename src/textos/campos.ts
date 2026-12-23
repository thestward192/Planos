import { textos } from './es';

/** Nombre visible de una clave del catálogo. Una clave nueva se ve igual aunque falte su texto. */
export function textoDeCampo(grupo: keyof typeof textos.campos, clave: string): string {
  const nombres: Readonly<Record<string, string>> = textos.campos[grupo];
  return nombres[clave] ?? clave.charAt(0).toUpperCase() + clave.slice(1);
}
