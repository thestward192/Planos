import type { Documento } from './tipos';

interface Problema {
  ruta: string[];
  mensaje: string;
}

/** Revisa lo que un esquema por campos no ve: ids, códigos, orden y jerarquía. */
export function buscarProblemas(doc: Pick<Documento, 'objetos' | 'orden'>): Problema[] {
  const problemas: Problema[] = [];
  const objetos = new Map(Object.entries(doc.objetos));
  const codigos = new Set<string>();

  for (const [clave, objeto] of objetos) {
    const anotar = (campo: string, mensaje: string) =>
      problemas.push({ ruta: ['objetos', clave, campo], mensaje });

    if (objeto.id !== clave) anotar('id', 'El id no coincide con su clave');
    if (codigos.has(objeto.codigo)) anotar('codigo', `Código repetido: ${objeto.codigo}`);
    codigos.add(objeto.codigo);

    if (objeto.padre !== null && objetos.get(objeto.padre)?.clase !== 'sector') {
      anotar('padre', 'El padre no es un sector del documento');
    }
    const vistos = new Set([clave]);
    for (let padre = objeto.padre; padre !== null; padre = objetos.get(padre)?.padre ?? null) {
      if (vistos.has(padre)) {
        anotar('padre', 'Un sector no puede estar dentro de sí mismo');
        break;
      }
      vistos.add(padre);
    }
  }

  const enOrden = new Set(doc.orden);
  if (
    enOrden.size !== doc.orden.length ||
    enOrden.size !== objetos.size ||
    doc.orden.some((id) => !objetos.has(id))
  ) {
    problemas.push({ ruta: ['orden'], mensaje: 'El orden no coincide con los objetos' });
  }
  return problemas;
}
