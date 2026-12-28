import { formatearNumero, leerNumero } from './numeros';
import { Objetivo } from './objetivo';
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

/** Un objetivo que todavía no empezó no pide avances. */
export const pideAvances = (o: Objetivo, hoy: string): boolean => o.empiezaEn <= hoy;

export function anotacionNueva(id: string, o: Objetivo, hoy: string): Anotacion {
  return {
    id,
    fecha: hoy,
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

export function erroresAnotacion(o: Objetivo, a: Anotacion, hoy: string): ErroresAnotacion {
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
      if (o.pasos.every((p) => a.hechos.includes(p.id) === (p.hechoEn !== null))) {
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
        if (hecho === (p.hechoEn !== null)) return p;
        return { ...p, hechoEn: hecho ? a.fecha : null, nota: hecho ? nota : null };
      }),
    };
  }
  const avance = { id: a.id, fecha: a.fecha, valor: leerNumero(a.valor) ?? 0, nota };
  return { ...o, avances: [...o.avances.filter((x) => x.id !== a.id), avance] };
}

/** Texto del aviso al guardar. Mira el vitral completo: es lo que la persona ve cambiar. */
export function describirGuardado(
  antes: readonly Objetivo[],
  despues: readonly Objetivo[],
  objetivoId: string,
): string {
  const progreso = (lista: readonly Objetivo[]) => {
    const o = lista.find((x) => x.id === objetivoId);
    return o ? progresoDe(o) : 0;
  };
  if (progreso(antes) < 1 && progreso(despues) >= 1) return 'Guardado: objetivo cumplido';
  const nuevos =
    construirVitral(enVitral(despues)).encendidos - construirVitral(enVitral(antes)).encendidos;
  if (nuevos <= 0) return 'Avance guardado';
  return nuevos === 1 ? 'Guardado: 1 vidrio nuevo' : `Guardado: ${nuevos} vidrios nuevos`;
}
