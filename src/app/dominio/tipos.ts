export const CATEGORIAS = [
  'finanzas',
  'personal',
  'bienestar',
  'relaciones',
  'profesional',
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export type Cierre = 'cumplido' | 'a_medias' | 'no_se_dio' | 'ya_no_era_para_mi';

/** Un registro de avance. `fecha` es local, en formato AAAA-MM-DD. */
export interface Avance {
  fecha: string;
  valor: number;
}

export interface Paso {
  hechoEn: string | null;
}

/** Cada tipo guarda solo lo que necesita para medirse. */
export type Medicion =
  /** Suma hasta llegar a `meta`: 10 libros, 3 clientes, un monto. */
  | { tipo: 'cantidad'; meta: number }
  /** `veces` por período, durante `meta` períodos: 4 por semana, 40 semanas. */
  | { tipo: 'frecuencia'; meta: number; veces: number; periodo: 'semana' | 'mes' }
  /** Va de `inicial` a `meta`, para arriba o para abajo. */
  | { tipo: 'cambio'; inicial: number; meta: number }
  /** Lista de pasos que se tildan. */
  | { tipo: 'pasos' };
