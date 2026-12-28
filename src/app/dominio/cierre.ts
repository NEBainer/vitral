import { progresoDe, resumenAvance } from './anotar';
import { formatearNumero } from './numeros';
import { NOMBRE_CATEGORIA, Objetivo } from './objetivo';
import { Categoria, CATEGORIAS, Cierre } from './tipos';

/** Las opciones del recorrido, dichas por la persona. */
export const OPCIONES_CIERRE: readonly { valor: Cierre; texto: string }[] = [
  { valor: 'cumplido', texto: 'Lo cumplí' },
  { valor: 'a_medias', texto: 'Quedó a medias' },
  { valor: 'no_se_dio', texto: 'No se dio' },
  { valor: 'ya_no_era_para_mi', texto: 'Ya no era para mí' },
];

/** Cómo se muestra un objetivo ya cerrado. */
export const NOMBRE_CIERRE: Record<Cierre, string> = {
  cumplido: 'Cumplido',
  a_medias: 'Quedó a medias',
  no_se_dio: 'No se dio',
  ya_no_era_para_mi: 'Ya no era para mí',
};

export const puedeCerrarse = (anio: number, hoy: string): boolean => hoy >= `${anio}-12-01`;

/**
 * La fecha importa: "Ya no era para mí" se puede usar en marzo, y si es el único objetivo eso no
 * cierra el año.
 */
export const estaCerrado = (anio: number, objetivos: readonly Objetivo[], hoy: string): boolean =>
  puedeCerrarse(anio, hoy) && objetivos.length > 0 && objetivos.every((o) => o.cierre !== null);

/** El cierre ya se empezó. Lo descartado durante el año no cuenta como empezarlo. */
export const cierreEmpezado = (objetivos: readonly Objetivo[]): boolean =>
  objetivos.some((o) => o.cierre !== null && o.cierre !== 'ya_no_era_para_mi');

/** Mismo orden que los pétalos del vitral. */
export const enOrden = (objetivos: readonly Objetivo[]): Objetivo[] =>
  [...objetivos].sort((a, b) => CATEGORIAS.indexOf(a.categoria) - CATEGORIAS.indexOf(b.categoria));

/** El próximo sin cerrar después de `desde`, dando la vuelta. -1 si no queda ninguno. */
export function siguientePendiente(objetivos: readonly Objetivo[], desde: number): number {
  for (let i = 1; i <= objetivos.length; i++) {
    const k = (desde + i) % objetivos.length;
    if (objetivos[k].cierre === null) return k;
  }
  return -1;
}

/** Solo se supone lo que muestran los avances: el resto lo decide la persona. */
export const cierreSugerido = (o: Objetivo): Cierre | null =>
  o.cierre ?? (progresoDe(o) >= 1 ? 'cumplido' : null);

/** Hasta dónde se llegó, sin juzgar. */
export function balance(o: Objetivo): string {
  if (progresoDe(o) >= 1) return 'Llegaste a la meta.';
  const m = o.medicion;
  if (m.tipo === 'pasos') {
    return o.pasos.some((p) => p.hechoEn !== null)
      ? `Hiciste ${resumenAvance(o)}.`
      : 'Quedó sin pasos hechos.';
  }
  if (o.avances.length === 0) return 'Quedó sin avances anotados.';
  if (m.tipo === 'frecuencia') return `Completaste ${resumenAvance(o)}.`;
  if (m.tipo === 'cantidad') return `Llegaste a ${resumenAvance(o)}.`;
  const valores = o.avances.map((a) => a.valor);
  const mejor = m.meta > m.inicial ? Math.max(...valores) : Math.min(...valores);
  const llegada = `${formatearNumero(mejor)} ${o.unidad}`.trim();
  return `Tu mejor valor fue ${llegada}. La meta era ${formatearNumero(m.meta)}.`;
}

/** "5 de 9 cumplidos": vale lo que la persona eligió al cerrar. */
export function contarCumplidos(objetivos: readonly Objetivo[]): string {
  const total = objetivos.length;
  const cumplidos = objetivos.filter((o) => o.cierre === 'cumplido').length;
  return `${cumplidos} de ${total} ${total === 1 ? 'cumplido' : 'cumplidos'}`;
}

/** Bajada de cada vitral en la galería. */
export function resumenAnio(anio: number, objetivos: readonly Objetivo[], hoy: string): string {
  if (estaCerrado(anio, objetivos, hoy)) return contarCumplidos(objetivos);
  const total = objetivos.length;
  const cuantos = total === 1 ? '1 objetivo' : `${total} objetivos`;
  const actual = Number(hoy.slice(0, 4));
  if (anio > actual) return `${cuantos} para empezar`;
  const cerrando = puedeCerrarse(anio, hoy) && cierreEmpezado(objetivos);
  if (anio === actual && !cerrando) return `${cuantos} en curso`;
  const faltan = objetivos.filter((o) => o.cierre === null).length;
  return `Falta cerrar ${faltan} de ${total}`;
}

export interface Anio {
  anio: number;
  objetivos: Objetivo[];
}

/** Un grupo por año, del más nuevo al más viejo. */
export function agruparPorAnio(objetivos: readonly Objetivo[]): Anio[] {
  const anios = [...new Set(objetivos.map((o) => o.anio))].sort((a, b) => b - a);
  return anios.map((anio) => ({ anio, objetivos: objetivos.filter((o) => o.anio === anio) }));
}

/**
 * La categoría con más objetivos cumplidos entre los años cerrados. Con un solo año, o si hay
 * empate, no hay nada que afirmar.
 */
export function categoriaDestacada(
  anios: readonly Anio[],
  hoy: string,
): { titulo: string; detalle: string } | null {
  const cerrados = anios.filter((a) => estaCerrado(a.anio, a.objetivos, hoy));
  if (cerrados.length < 2) return null;
  const todos = cerrados.flatMap((a) => a.objetivos);
  const cuentas = CATEGORIAS.map((categoria: Categoria) => {
    const propios = todos.filter((o) => o.categoria === categoria);
    const cumplidos = propios.filter((o) => o.cierre === 'cumplido').length;
    return { categoria, total: propios.length, cumplidos };
  }).sort((a, b) => b.cumplidos - a.cumplidos);
  const [primera, segunda] = cuentas;
  if (primera.cumplidos === 0 || primera.cumplidos === segunda.cumplidos) return null;
  const { categoria, cumplidos, total } = primera;
  const cuantos =
    cumplidos === total ? `sus ${total} objetivos` : `${cumplidos} de sus ${total} objetivos`;
  return {
    titulo: `${NOMBRE_CATEGORIA[categoria]} es lo que más completás`,
    detalle: `Cumpliste ${cuantos} en los ${cerrados.length} años que cerraste.`,
  };
}

/** Todo lo que se escribió en un año, para guardar fuera de la app. */
export function respaldo(anio: number, objetivos: readonly Objetivo[], dia: string): string {
  return JSON.stringify({ app: 'Vitral', version: 1, anio, exportadoEl: dia, objetivos }, null, 2);
}
