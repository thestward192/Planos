import { leerDocumento } from '../dominio/migrar';
import { crearCopia } from '../estado/proyectos';
import { textos } from '../textos/es';
import { mostrarAviso } from './base/avisoActual';
import { irAProyecto } from './ruta';

/** Descarga el proyecto como archivo, para respaldarlo o pasarlo a otra computadora. */
export function descargar(nombre: string, texto: string): void {
  const enlace = document.createElement('a');
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  enlace.href = url;
  // Windows no acepta estos signos en el nombre de un archivo
  enlace.download = `${nombre.replace(/[\\/:*?"<>|]+/g, ' ').trim() || textos.proyectos.nuevoNombre}.json`;
  enlace.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
}

/** Abre un archivo como proyecto nuevo. Uno dañado solo avisa: nunca reemplaza nada. */
export async function importar(archivo: File): Promise<void> {
  try {
    const leido = leerDocumento(await archivo.text());
    if (leido.ok) {
      irAProyecto(await crearCopia(leido.documento, leido.documento.nombre));
      return;
    }
    console.warn(archivo.name, leido.motivo, leido.detalles);
    mostrarAviso(textos.proyectos.archivoMalo[leido.motivo]);
  } catch (error) {
    console.warn(error);
    mostrarAviso(textos.proyectos.noSeLeyo);
  }
}
