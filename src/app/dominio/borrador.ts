import { diasEntre, inicioPorDefecto } from './fechas';
import { leerNumero } from './numeros';
import { Dificultad, Objetivo } from './objetivo';
import { Categoria, Medicion } from './tipos';

export type Tipo = Medicion['tipo'];

/** Lo que se está escribiendo. Los números quedan como texto hasta validar, para no perder nada. */
export interface Borrador {
  id: string;
  anio: number;
  categoria: Categoria | null;
  titulo: string;
  porQue: string;
  tipo: Tipo;
  /** Cantidad total o valor final del cambio. */
  meta: string;
  unidad: string;
  veces: string;
  periodo: 'semana' | 'mes';
  /** `null` mientras se usa el valor sugerido. */
  periodos: string | null;
  inicial: string;
  pasos: { id: string; titulo: string }[];
  empiezaEn: string;
  terminaEn: string;
  dificultad: Dificultad | null;
}

export type Errores = Partial<Record<keyof Borrador, string>>;

export function borradorNuevo(id: string, anio: number, hoy: string): Borrador {
  return {
    id,
    anio,
    categoria: null,
    titulo: '',
    porQue: '',
    tipo: 'cantidad',
    meta: '',
    unidad: '',
    veces: '',
    periodo: 'semana',
    periodos: null,
    inicial: '',
    pasos: [],
    empiezaEn: inicioPorDefecto(anio, hoy),
    terminaEn: `${anio}-12-31`,
    dificultad: null,
  };
}

export function borradorDe(o: Objetivo): Borrador {
  const m = o.medicion;
  const texto = (n: number) => String(n).replace('.', ',');
  return {
    ...borradorNuevo(o.id, o.anio, o.empiezaEn),
    categoria: o.categoria,
    titulo: o.titulo,
    porQue: o.porQue,
    unidad: o.unidad,
    empiezaEn: o.empiezaEn,
    terminaEn: o.terminaEn,
    dificultad: o.dificultad,
    tipo: m.tipo,
    meta: m.tipo === 'cantidad' || m.tipo === 'cambio' ? texto(m.meta) : '',
    inicial: m.tipo === 'cambio' ? texto(m.inicial) : '',
    veces: m.tipo === 'frecuencia' ? texto(m.veces) : '',
    periodo: m.tipo === 'frecuencia' ? m.periodo : 'semana',
    periodos: m.tipo === 'frecuencia' ? texto(m.meta) : null,
    pasos: o.pasos.map(({ id, titulo }) => ({ id, titulo })),
  };
}

/** Al cambiar de año, las fechas anteriores ya no sirven. */
export const conAnio = (b: Borrador, anio: number, hoy: string): Borrador => ({
  ...b,
  anio,
  empiezaEn: inicioPorDefecto(anio, hoy),
  terminaEn: `${anio}-12-31`,
});

/** Un año da 40 semanas o 12 meses. Un plazo más corto baja en proporción. */
export function periodosSugeridos(
  b: Pick<Borrador, 'periodo' | 'empiezaEn' | 'terminaEn'>,
): number {
  const base = b.periodo === 'semana' ? 40 : 12;
  const parte = Math.min(1, diasEntre(b.empiezaEn, b.terminaEn) / 365);
  return parte > 0 ? Math.max(1, Math.round(base * parte)) : base;
}

export const periodosDe = (b: Borrador): string => b.periodos ?? String(periodosSugeridos(b));

export const empiezaEnNegativo = (titulo: string): boolean =>
  /^\s*(dejar de|no|evitar|parar de|abandonar)(?=\s|$)/i.test(titulo);

export function erroresPaso1(b: Borrador): Errores {
  const e: Errores = {};
  if (!b.categoria) e.categoria = 'Elegí una categoría.';
  if (b.titulo.trim().length < 3) e.titulo = 'Escribí qué querés lograr.';
  return e;
}

export function erroresPaso2(b: Borrador): Errores {
  const e: Errores = {};
  const meta = leerNumero(b.meta);
  const entero = (texto: string, max: number) => {
    const n = leerNumero(texto);
    return n !== null && Number.isInteger(n) && n >= 1 && n <= max;
  };
  if (b.tipo === 'cantidad' && (meta === null || meta <= 0)) {
    e.meta = 'Escribí un número mayor que 0.';
  }
  if (b.tipo === 'cambio') {
    const inicial = leerNumero(b.inicial);
    if (inicial === null) e.inicial = 'Escribí de qué número partís.';
    if (meta === null) e.meta = 'Escribí a qué número querés llegar.';
    else if (meta === inicial) e.meta = 'Tiene que ser distinto del número de partida.';
  }
  if (b.tipo === 'frecuencia') {
    if (!entero(b.veces, 31)) e.veces = 'Escribí un número entero, de 1 a 31.';
    if (!entero(periodosDe(b), 366)) e.periodos = 'Escribí un número entero, de 1 en adelante.';
  }
  if (b.tipo === 'pasos' && !b.pasos.some((p) => p.titulo.trim())) {
    e.pasos = 'Escribí al menos un paso.';
  }
  const enElAnio = (fecha: string) => fecha.startsWith(`${b.anio}-`);
  if (!enElAnio(b.empiezaEn)) e.empiezaEn = `Elegí una fecha de ${b.anio}.`;
  if (!enElAnio(b.terminaEn)) e.terminaEn = `Elegí una fecha de ${b.anio}.`;
  else if (b.terminaEn < b.empiezaEn) e.terminaEn = 'Tiene que ser después de que empieza.';
  return e;
}

/** La medición lista para guardar. Solo tiene sentido sin errores en el paso 2. */
export function medicionDe(b: Borrador): Medicion {
  const n = (texto: string) => leerNumero(texto) ?? 0;
  switch (b.tipo) {
    case 'cantidad':
      return { tipo: 'cantidad', meta: n(b.meta) };
    case 'frecuencia':
      return {
        tipo: 'frecuencia',
        meta: n(periodosDe(b)),
        veces: n(b.veces),
        periodo: b.periodo,
      };
    case 'cambio':
      return { tipo: 'cambio', inicial: n(b.inicial), meta: n(b.meta) };
    case 'pasos':
      return { tipo: 'pasos' };
  }
}

/** Qué letras SMART se encienden. Es una guía: no bloquea nada. */
export function smart(
  b: Borrador,
  paso: 1 | 2,
): { letra: string; nombre: string; listo: boolean }[] {
  const e = paso === 2 ? erroresPaso2(b) : null;
  const plazoMal = !e || e.empiezaEn || e.terminaEn;
  const medidaMal = !e || e.meta || e.inicial || e.veces || e.periodos || e.pasos;
  return [
    {
      letra: 'S',
      nombre: 'Específico',
      listo: b.titulo.trim().length > 7 && !empiezaEnNegativo(b.titulo),
    },
    { letra: 'M', nombre: 'Medible', listo: !medidaMal },
    {
      letra: 'A',
      nombre: 'Alcanzable',
      listo: b.dificultad === 'facil' || b.dificultad === 'desafiante',
    },
    { letra: 'R', nombre: 'Relevante', listo: b.porQue.trim().length > 3 },
    { letra: 'T', nombre: 'Con plazo', listo: !plazoMal },
  ];
}
