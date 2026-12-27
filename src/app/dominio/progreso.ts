import { Avance, Medicion, Paso } from './tipos';

/** Tope mientras no se cumplió: el último vidrio se reserva para el final. */
const CASI = 0.999;

const limitar = (x: number): number => Math.min(1, Math.max(0, x));

/** Clave del mes ("2027-03") o del lunes de esa semana ("2027-03-01"). */
export function clavePeriodo(fecha: string, periodo: 'semana' | 'mes'): string {
  if (periodo === 'mes') return fecha.slice(0, 7);
  // Se calcula en UTC a propósito: así el huso horario no corre el día.
  const d = new Date(`${fecha}T00:00:00Z`);
  const desdeLunes = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - desdeLunes);
  return d.toISOString().slice(0, 10);
}

/** Veces registradas en cada período. */
export function vecesPorPeriodo(
  avances: readonly Avance[],
  periodo: 'semana' | 'mes',
): Map<string, number> {
  const cuenta = new Map<string, number>();
  for (const a of avances) {
    const clave = clavePeriodo(a.fecha, periodo);
    cuenta.set(clave, (cuenta.get(clave) ?? 0) + a.valor);
  }
  return cuenta;
}

/** Avance de un objetivo, de 0 a 1. Devuelve 1 solo si está cumplido. */
export function calcularProgreso(
  medicion: Medicion,
  avances: readonly Avance[],
  pasos: readonly Paso[] = [],
): number {
  switch (medicion.tipo) {
    case 'cantidad': {
      const total = avances.reduce((suma, a) => suma + a.valor, 0);
      return total >= medicion.meta ? 1 : Math.min(CASI, limitar(total / medicion.meta));
    }
    case 'frecuencia': {
      // Una semana a medias suma su parte, pero para cumplir cuentan las completas.
      let completos = 0;
      let parcial = 0;
      for (const veces of vecesPorPeriodo(avances, medicion.periodo).values()) {
        if (veces >= medicion.veces) completos++;
        parcial += limitar(veces / medicion.veces);
      }
      return completos >= medicion.meta ? 1 : Math.min(CASI, parcial / medicion.meta);
    }
    case 'cambio': {
      // Se toma el mejor valor alcanzado: un retroceso no apaga vidrios.
      const { inicial, meta } = medicion;
      const mejor = Math.max(0, ...avances.map((a) => (a.valor - inicial) / (meta - inicial)));
      return mejor >= 1 ? 1 : Math.min(CASI, mejor);
    }
    case 'pasos': {
      if (pasos.length === 0) return 0;
      return pasos.filter((p) => p.hechoEn !== null).length / pasos.length;
    }
  }
}
