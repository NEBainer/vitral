import { formatearNumero, leerNumero } from './numeros';
import { NOMBRE_CATEGORIA, Objetivo } from './objetivo';
import { calcularProgreso, vecesPorPeriodo } from './progreso';
import { construirVitral, ObjetivoEnVitral } from './vitral';

/** Lo que se está anotando. El valor queda como texto hasta validar. */
export interface Anotacion {
  /** Se genera antes de guardar: reintentar no duplica el avance. */
  id: string;
  fecha: string;
  valor: string;
  nota: string;
  /** Ids de los pasos tildados (solo en objetivos de pasos). */
  hechos: readonly string[];
}

export type ErroresAnotacion = Partial<Record<'valor' | 'fecha' | 'hechos', string>>;

export const progresoDe = (o: Objetivo): number => calcularProgreso(o.medicion, o.avances, o.pasos);

export const enVitral = (objetivos: readonly Objetivo[]): ObjetivoEnVitral[] =>
  objetivos.map((o) => ({ id: o.id, categoria: o.categoria, progreso: progresoDe(o) }));

/** Un objetivo que todavía no empezó, o que ya se cerró, no pide avances. */
export const pideAvances = (o: Objetivo, hoy: string): boolean =>
  o.empiezaEn <= hoy && o.cierre === null;

export function anotacionNueva(id: string, o: Objetivo, hoy: string): Anotacion {
  const ultimoDia = `${o.anio}-12-31`;
  return {
    id,
    // Al completar un año que ya pasó, hoy no es una fecha válida.
    fecha: hoy > ultimoDia ? ultimoDia : hoy,
    // En cambio se anota el valor medido: no hay uno razonable para suponer.
    valor: o.medicion.tipo === 'cambio' ? '' : '1',
    nota: '',
    hechos: o.pasos.filter((p) => p.hechoEn !== null).map((p) => p.id),
  };
}

/** Lo hecho hasta ahora, en corto: "4 de 6 cuotas". */
export function resumenAvance(o: Objetivo): string {
  const m = o.medicion;
  const n = formatearNumero;
  switch (m.tipo) {
    case 'cantidad': {
      const total = o.avances.reduce((suma, a) => suma + a.valor, 0);
      return o.unidad === '$'
        ? `$${n(total)} de $${n(m.meta)}`
        : `${n(total)} de ${n(m.meta)} ${o.unidad}`.trim();
    }
    case 'frecuencia': {
      const veces = [...vecesPorPeriodo(o.avances, m.periodo).values()];
      const completos = veces.filter((v) => v >= m.veces).length;
      return `${n(completos)} de ${n(m.meta)} ${m.periodo === 'semana' ? 'semanas' : 'meses'}`;
    }
    case 'cambio': {
      const ultimo = o.avances.reduce<{ fecha: string; valor: number } | null>(
        (u, a) => (u === null || a.fecha >= u.fecha ? a : u),
        null,
      );
      return `${n(ultimo?.valor ?? m.inicial)}, meta ${n(m.meta)} ${o.unidad}`.trim();
    }
    case 'pasos':
      return `${o.pasos.filter((p) => p.hechoEn !== null).length} de ${o.pasos.length} pasos`;
  }
}

export function erroresAnotacion(
  o: Objetivo,
  a: Anotacion,
  hoy: string,
  editando = false,
): ErroresAnotacion {
  const e: ErroresAnotacion = {};
  const valor = leerNumero(a.valor);
  switch (o.medicion.tipo) {
    case 'cantidad':
      if (valor === null || valor <= 0) e.valor = 'Escribí un número mayor que 0.';
      break;
    case 'frecuencia':
      if (valor === null || valor < 1 || !Number.isInteger(valor)) {
        e.valor = 'Escribí un número entero, de 1 en adelante.';
      }
      break;
    case 'cambio':
      if (valor === null) e.valor = 'Escribí el número de hoy.';
      break;
    case 'pasos':
      // Al corregir un paso ya hecho puede cambiar solo la fecha o la nota.
      if (!editando && o.pasos.every((p) => a.hechos.includes(p.id) === (p.hechoEn !== null))) {
        e.hechos = 'Tildá el paso que hiciste.';
      }
  }
  if (!a.fecha.startsWith(`${o.anio}-`)) e.fecha = `Elegí una fecha de ${o.anio}.`;
  else if (a.fecha > hoy) e.fecha = 'Todavía no llegó esa fecha.';
  return e;
}

/** Cómo queda el objetivo con lo anotado. Los pasos que no cambian conservan su fecha. */
export function aplicar(o: Objetivo, a: Anotacion): Objetivo {
  const nota = a.nota.trim() || null;
  if (o.medicion.tipo === 'pasos') {
    return {
      ...o,
      pasos: o.pasos.map((p) => {
        const hecho = a.hechos.includes(p.id);
        // Si la anotación lleva el id del paso, se está corrigiendo ese.
        if (hecho === (p.hechoEn !== null) && p.id !== a.id) return p;
        return { ...p, hechoEn: hecho ? a.fecha : null, nota: hecho ? nota : null };
      }),
    };
  }
  const avance = { id: a.id, fecha: a.fecha, valor: leerNumero(a.valor) ?? 0, nota };
  const existe = o.avances.some((x) => x.id === a.id);
  return {
    ...o,
    avances: existe ? o.avances.map((x) => (x.id === a.id ? avance : x)) : [...o.avances, avance],
  };
}

export interface Cambio {
  vidriosAntes: number;
  vidriosDespues: number;
  /** Solo cuando pasa de menos de 1 a 1: sumar a algo ya cumplido no vuelve a festejar. */
  cumplido: boolean;
}

/** Qué cambió al guardar. Mira el vitral completo: es lo que la persona ve cambiar. */
export function compararVitral(
  antes: readonly Objetivo[],
  despues: readonly Objetivo[],
  objetivoId: string,
): Cambio {
  const progreso = (lista: readonly Objetivo[]) => {
    const o = lista.find((x) => x.id === objetivoId);
    return o ? progresoDe(o) : 0;
  };
  return {
    vidriosAntes: construirVitral(enVitral(antes)).encendidos,
    vidriosDespues: construirVitral(enVitral(despues)).encendidos,
    cumplido: progreso(antes) < 1 && progreso(despues) >= 1,
  };
}

/** Texto del aviso al guardar. */
export function describirGuardado(c: Cambio): string {
  if (c.cumplido) return 'Guardado: objetivo cumplido';
  const nuevos = c.vidriosDespues - c.vidriosAntes;
  if (nuevos <= 0) return 'Avance guardado';
  return nuevos === 1 ? 'Guardado: 1 vidrio nuevo' : `Guardado: ${nuevos} vidrios nuevos`;
}

/** Bajada de la celebración: nombra lo más grande que se completó. */
export function detalleCumplido(objetivos: readonly Objetivo[], o: Objetivo): string {
  const completos = (lista: readonly Objetivo[]) => lista.every((x) => progresoDe(x) >= 1);
  if (completos(objetivos)) return 'Objetivo cumplido. Tu vitral quedó completo.';
  return completos(objetivos.filter((x) => x.categoria === o.categoria))
    ? `Objetivo cumplido. ${NOMBRE_CATEGORIA[o.categoria]} quedó completa.`
    : 'Objetivo cumplido.';
}
