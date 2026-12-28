import { diaCorto, nombreMes } from './fechas';
import { formatearNumero } from './numeros';
import { Avance, Categoria, Cierre, Medicion, Paso } from './tipos';

export type Dificultad = 'facil' | 'desafiante' | 'muy_dificil';

export interface Objetivo {
  id: string;
  anio: number;
  categoria: Categoria;
  titulo: string;
  porQue: string;
  medicion: Medicion;
  unidad: string;
  empiezaEn: string;
  terminaEn: string;
  dificultad: Dificultad | null;
  cierre: Cierre | null;
  /** "¿Qué te llevás?". Puede estar escrito antes de cerrar. */
  aprendizaje: string | null;
  avances: (Avance & { id: string; nota: string | null })[];
  pasos: (Paso & { id: string; titulo: string; nota: string | null })[];
}

export const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  finanzas: 'Finanzas',
  personal: 'Personal',
  bienestar: 'Bienestar',
  relaciones: 'Relaciones',
  profesional: 'Profesional',
};

const plural = (n: number, uno: string, varios: string) =>
  `${formatearNumero(n)} ${n === 1 ? uno : varios}`;

/** Un paso tildado también es algo hecho que se pierde al borrar. */
export const avancesQuePierde = (o: Objetivo): number =>
  o.avances.length + o.pasos.filter((p) => p.hechoEn !== null).length;

export function describirPerdida(avances: number): string {
  if (avances === 0) return 'Todavía no tiene avances. No se puede deshacer.';
  const cuantos = avances === 1 ? 'Se pierde 1 avance.' : `Se pierden ${avances} avances.`;
  return `${cuantos} No se puede deshacer.`;
}

export function describirMeta(o: Pick<Objetivo, 'medicion' | 'unidad' | 'pasos'>): string {
  const { medicion: m, unidad } = o;
  const conUnidad = (n: number) =>
    unidad === '$' ? `$${formatearNumero(n)}` : `${formatearNumero(n)} ${unidad}`.trim();
  switch (m.tipo) {
    case 'cantidad':
      return conUnidad(m.meta);
    case 'frecuencia': {
      const periodos =
        m.periodo === 'semana'
          ? plural(m.meta, 'semana', 'semanas')
          : plural(m.meta, 'mes', 'meses');
      return `${plural(m.veces, 'vez', 'veces')} por ${m.periodo}, ${periodos}`;
    }
    case 'cambio':
      return `De ${formatearNumero(m.inicial)} a ${conUnidad(m.meta)}`;
    case 'pasos':
      return plural(o.pasos.length, 'paso', 'pasos');
  }
}

export function describirPlazo(o: Pick<Objetivo, 'empiezaEn' | 'terminaEn'>, hoy: string): string {
  return o.empiezaEn > hoy
    ? `Empieza en ${nombreMes(o.empiezaEn)}`
    : `Hasta el ${diaCorto(o.terminaEn)}`;
}
