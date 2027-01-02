/** Día local en AAAA-MM-DD. No usa toISOString(): desde las 21 h de Argentina daría mañana. */
export function hoyLocal(ahora = new Date()): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}

/** Años en los que se pueden cargar objetivos: en diciembre se suma el próximo. */
export function aniosParaCargar(hoy: string): number[] {
  const anio = Number(hoy.slice(0, 4));
  return hoy.slice(5, 7) === '12' ? [anio, anio + 1] : [anio];
}

/** El más viejo que acepta la base (restricción de `objetivos.anio`). */
const PRIMER_ANIO = 2020;

/** Al crear se suman los años que ya pasaron, para armar el historial. Del más nuevo al más viejo. */
export function aniosParaElegir(hoy: string): number[] {
  const ultimo = Math.max(...aniosParaCargar(hoy));
  return Array.from({ length: ultimo - PRIMER_ANIO + 1 }, (_, i) => ultimo - i);
}

export const yaPaso = (anio: number, hoy: string): boolean => anio < Number(hoy.slice(0, 4));

/** Por defecto un objetivo empieza hoy, o el 1 de enero si es de otro año. */
export function inicioPorDefecto(anio: number, hoy: string): string {
  return hoy.startsWith(`${anio}-`) ? hoy : `${anio}-01-01`;
}

/** Días entre dos fechas, contando las dos. */
export function diasEntre(desde: string, hasta: string): number {
  return (Date.parse(hasta) - Date.parse(desde)) / 86_400_000 + 1;
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const nombreMes = (fecha: string): string => MESES[Number(fecha.slice(5, 7)) - 1];

/** "31 dic" */
export const diaCorto = (fecha: string): string =>
  `${Number(fecha.slice(8, 10))} ${nombreMes(fecha).slice(0, 3)}`;
