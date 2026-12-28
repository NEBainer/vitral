import { Anotacion, progresoDe } from './anotar';
import { diaCorto, diasEntre, nombreMes } from './fechas';
import { formatearNumero } from './numeros';
import { Objetivo } from './objetivo';
import { vecesPorPeriodo } from './progreso';
import { vidriosEncendidos, vidriosPorObjetivo } from './vitral';

/** Cuánto se hizo y cuánto hay que hacer, en la unidad de cada tipo. */
interface Medida {
  hecho: number;
  total: number;
  /** Lo hecho contando también las semanas a medias: es lo que se compara con el ritmo. */
  paraRitmo: number;
  uno: string;
  varios: string;
}

function medir(o: Objetivo): Medida {
  const m = o.medicion;
  // La unidad la escribe la persona y no se sabe su singular: se evita usarla con 1.
  const libre = { uno: '', varios: o.unidad };
  switch (m.tipo) {
    case 'cantidad': {
      const hecho = o.avances.reduce((suma, a) => suma + a.valor, 0);
      return { hecho, total: m.meta, paraRitmo: hecho, ...libre };
    }
    case 'cambio': {
      const signo = Math.sign(m.meta - m.inicial);
      const hecho = Math.max(0, ...o.avances.map((a) => (a.valor - m.inicial) * signo));
      return { hecho, total: Math.abs(m.meta - m.inicial), paraRitmo: hecho, ...libre };
    }
    case 'frecuencia': {
      const veces = [...vecesPorPeriodo(o.avances, m.periodo).values()];
      const nombres =
        m.periodo === 'semana'
          ? { uno: 'semana', varios: 'semanas' }
          : { uno: 'mes', varios: 'meses' };
      return {
        hecho: veces.filter((v) => v >= m.veces).length,
        total: m.meta,
        paraRitmo: progresoDe(o) * m.meta,
        ...nombres,
      };
    }
    case 'pasos': {
      const hecho = o.pasos.filter((p) => p.hechoEn !== null).length;
      return { hecho, total: o.pasos.length, paraRitmo: hecho, uno: 'paso', varios: 'pasos' };
    }
  }
}

/** Evita los decimales de más del punto flotante: 0,1 + 0,2. */
const redondear = (n: number, paso = 1e-6): number =>
  Math.round(Math.round(n / paso) * paso * 1e6) / 1e6;

function conUnidad(n: number, unidad: string): string {
  return unidad === '$' ? `$${formatearNumero(n)}` : `${formatearNumero(n)} ${unidad}`.trim();
}

/** Hasta la mitad se muestra lo hecho; pasada la mitad, lo que falta. */
export function titular(o: Objetivo): string {
  const progreso = progresoDe(o);
  if (progreso >= 1) return 'Objetivo cumplido';
  const { hecho, total, uno, varios } = medir(o);
  if (hecho <= 0) {
    return o.avances.length > 0 ? 'Vas sumando' : 'Todo listo para el primer avance';
  }
  if (progreso <= 0.5) {
    const verbo = o.medicion.tipo === 'cambio' ? 'Avanzaste' : 'Llevás';
    if (hecho !== 1 || varios === '$') return `${verbo} ${conUnidad(redondear(hecho), varios)}`;
    return uno ? `${verbo} 1 ${uno}` : `${verbo} 1 de ${conUnidad(total, varios)}`;
  }
  const falta = redondear(total - hecho);
  if (falta !== 1 || varios === '$') {
    const verbo = falta === 1 ? 'Te falta' : 'Te faltan';
    return `${verbo} ${conUnidad(falta, varios)}`;
  }
  return uno ? `Te falta 1 ${uno}` : `Te falta 1 de ${conUnidad(total, varios)}`;
}

/**
 * Compara con repartir el objetivo parejo en su plazo. Informa y no reta: si se viene atrás, dice
 * cuánto sería y cuánto tiempo queda. `null` si ya no aporta nada.
 */
export function describirRitmo(o: Objetivo, hoy: string): string | null {
  if (progresoDe(o) >= 1) return null;
  if (o.empiezaEn > hoy) {
    const mes = nombreMes(o.empiezaEn);
    return `Empieza en ${mes}. Ahí vas a poder anotar.`;
  }
  if (o.terminaEn < hoy) return `El plazo terminó el ${diaCorto(o.terminaEn)}.`;

  const { total, paraRitmo } = medir(o);
  if (total === 0) return null;
  const parte = diasEntre(o.empiezaEn, hoy) / diasEntre(o.empiezaEn, o.terminaEn);
  const m = o.medicion;
  // Un cambio chico (de 80 a 78) necesita un decimal para decir algo.
  const entero = Number.isInteger(total) && (m.tipo !== 'cambio' || total >= 5);
  const paso = entero ? 1 : 0.1;
  const justo = redondear(total * parte, paso);
  const diferencia = redondear(paraRitmo - justo);
  // Con metas grandes, una unidad no significa nada: ahorrar $1 de más no es ir adelante.
  const margen = Math.max(paso, total * 0.05);
  const valor =
    m.tipo === 'cambio' ? redondear(m.inicial + justo * Math.sign(m.meta - m.inicial)) : justo;
  const numero = o.unidad === '$' ? `$${formatearNumero(valor)}` : formatearNumero(valor);
  const referencia = `a esta altura, el ritmo parejo es ${numero}`;
  if (diferencia >= margen) return `Vas adelante: ${referencia}.`;
  if (diferencia > -margen) return 'Vas a buen ritmo.';
  return `${referencia[0].toUpperCase()}${referencia.slice(1)}. Tenés hasta el ${diaCorto(o.terminaEn)}.`;
}

export interface VidrioPanel {
  clave: number;
  relleno: string;
  encendido: boolean;
}

/** El tramo del objetivo en el vitral del año, estirado: mismos vidrios y mismos encendidos. */
export function panelDe(o: Objetivo, delAnio: readonly Objetivo[]): VidrioPanel[] {
  const cantidad = vidriosPorObjetivo(delAnio.filter((x) => x.categoria === o.categoria).length);
  const encendidos = vidriosEncendidos(progresoDe(o), cantidad);
  return Array.from({ length: cantidad }, (_, i) => {
    const encendido = i < encendidos;
    // De a 2 en 3 tonos: dos vidrios vecinos nunca quedan iguales.
    const tono = ((i * 2) % 3) + 1;
    return {
      clave: i,
      encendido,
      relleno: `var(--vidrio-${encendido ? o.categoria : 'apagado'}-${tono})`,
    };
  });
}

export interface Registro {
  /** Id del avance o del paso. */
  id: string;
  fecha: string;
  dia: string;
  titulo: string;
  nota: string | null;
}

/** Lo anotado, de lo más nuevo a lo más viejo. En pasos, los que ya se hicieron. */
export function historial(o: Objetivo): Registro[] {
  const registros =
    o.medicion.tipo === 'pasos'
      ? o.pasos
          .filter((p) => p.hechoEn !== null)
          .map((p) => ({ id: p.id, fecha: p.hechoEn!, titulo: p.titulo, nota: p.nota }))
      : o.avances.map((a) => ({
          id: a.id,
          fecha: a.fecha,
          titulo: describirValor(o, a.valor),
          nota: a.nota,
        }));
  return registros
    .reverse()
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map((r) => ({ ...r, dia: diaCorto(r.fecha) }));
}

function describirValor(o: Objetivo, valor: number): string {
  switch (o.medicion.tipo) {
    case 'frecuencia':
      return valor === 1 ? '1 vez' : `${formatearNumero(valor)} veces`;
    case 'cantidad':
      if (o.unidad === '$') return `+$${formatearNumero(valor)}`;
      return valor === 1 ? '+1' : `+${conUnidad(valor, o.unidad)}`;
    default:
      return conUnidad(valor, o.unidad);
  }
}

/** Lo ya anotado, listo para corregir en la hoja. */
export function anotacionDe(o: Objetivo, id: string): Anotacion | null {
  const hechos = o.pasos.filter((p) => p.hechoEn !== null).map((p) => p.id);
  const paso = o.pasos.find((p) => p.id === id);
  if (paso?.hechoEn) return { id, fecha: paso.hechoEn, valor: '', nota: paso.nota ?? '', hechos };
  const avance = o.avances.find((a) => a.id === id);
  if (!avance) return null;
  const valor = String(avance.valor).replace('.', ',');
  return { id, fecha: avance.fecha, valor, nota: avance.nota ?? '', hechos };
}

/** Saca un avance o destilda un paso. */
export function quitar(o: Objetivo, id: string): Objetivo {
  return {
    ...o,
    avances: o.avances.filter((a) => a.id !== id),
    pasos: o.pasos.map((p) => (p.id === id ? { ...p, hechoEn: null, nota: null } : p)),
  };
}
