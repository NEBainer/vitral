import { aplicar, enVitral, progresoDe } from './anotar';
import { anotacionDe, describirRitmo, historial, panelDe, quitar, titular } from './detalle';
import { Objetivo } from './objetivo';
import { construirVitral } from './vitral';

const objetivo = (cambios: Partial<Objetivo>): Objetivo => ({
  id: 'o1',
  anio: 2027,
  categoria: 'personal',
  titulo: 'Ejemplo',
  porQue: '',
  medicion: { tipo: 'cantidad', meta: 12 },
  unidad: 'libros',
  empiezaEn: '2027-01-01',
  terminaEn: '2027-12-31',
  dificultad: null,
  cierre: null,
  aprendizaje: null,
  avances: [],
  pasos: [],
  ...cambios,
});
let n = 0;
const avance = (valor: number, fecha = '2027-02-01', nota: string | null = null) => ({
  id: `a${n++}`,
  fecha,
  valor,
  nota,
});
const libros = (valor: number) => objetivo({ avances: valor ? [avance(valor)] : [] });
const plata = (valor: number) =>
  objetivo({
    medicion: { tipo: 'cantidad', meta: 100000 },
    unidad: '$',
    avances: [avance(valor)],
  });
const marca = (...valores: number[]) =>
  objetivo({
    medicion: { tipo: 'cambio', inicial: 60, meta: 50 },
    unidad: 'minutos',
    avances: valores.map((v) => avance(v)),
  });
const pasos = (hechos: number, total = 4) =>
  objetivo({
    medicion: { tipo: 'pasos' },
    pasos: Array.from({ length: total }, (_, i) => ({
      id: `p${i}`,
      titulo: `Paso ${i}`,
      hechoEn: i < hechos ? `2027-0${i + 1}-10` : null,
      nota: null,
    })),
  });
/** Semanas completas de 1 vez, desde el lunes 4 de enero. */
const semanas = (cuantas: number, meta = 40) =>
  objetivo({
    medicion: { tipo: 'frecuencia', meta, veces: 1, periodo: 'semana' },
    avances: Array.from({ length: cuantas }, (_, i) =>
      avance(1, new Date(Date.UTC(2027, 0, 4 + i * 7)).toISOString().slice(0, 10)),
    ),
  });

describe('titular', () => {
  it.each<[string, Objetivo]>([
    ['Todo listo para el primer avance', libros(0)],
    ['Llevás 1 de 12 libros', libros(1)],
    ['Llevás 6 libros', libros(6)],
    ['Te faltan 5 libros', libros(7)],
    ['Te falta 1 de 12 libros', libros(11)],
    ['Objetivo cumplido', libros(12)],
    ['Llevás $40.000', plata(40000)],
    ['Te faltan $25.000', plata(75000)],
    ['Avanzaste 4 minutos', marca(56)],
    ['Te faltan 3 minutos', marca(53, 58)],
    ['Vas sumando', marca(61)],
    ['Llevás 1 paso', pasos(1)],
    ['Te falta 1 paso', pasos(3)],
    ['Llevás 1 semana', semanas(1)],
    ['Te falta 1 semana', semanas(3, 4)],
  ])('%s', (esperado, o) => {
    expect(titular(o)).toBe(esperado);
  });

  it('no muestra decimales de más', () => {
    const o = objetivo({
      medicion: { tipo: 'cantidad', meta: 1 },
      unidad: 'km',
      avances: [avance(0.1), avance(0.2)],
    });
    expect(titular(o)).toBe('Llevás 0,3 km');
  });
});

describe('ritmo', () => {
  const JUNIO = '2027-06-30';

  it('usa el ejemplo del diseño: 7 de 12 a fines de junio', () => {
    expect(describirRitmo(libros(7), JUNIO)).toBe(
      'Vas adelante: a esta altura, el ritmo parejo es 6.',
    );
    expect(describirRitmo(libros(6), JUNIO)).toBe('Vas a buen ritmo.');
    expect(describirRitmo(libros(3), JUNIO)).toBe(
      'A esta altura, el ritmo parejo es 6. Tenés hasta el 31 dic.',
    );
  });

  it('recién empezado no marca atraso', () => {
    expect(describirRitmo(libros(0), '2027-01-02')).toBe('Vas a buen ritmo.');
  });

  it('con metas grandes, una diferencia mínima no cuenta', () => {
    expect(describirRitmo(plata(50000), JUNIO)).toBe('Vas a buen ritmo.');
    expect(describirRitmo(plata(70000), JUNIO)).toMatch(/^Vas adelante: .* es \$49\.589\.$/);
  });

  it('en cambio dice el valor esperado, también para abajo', () => {
    expect(describirRitmo(marca(53), JUNIO)).toBe(
      'Vas adelante: a esta altura, el ritmo parejo es 55.',
    );
  });

  it('se mide desde que empieza, no desde enero', () => {
    const o = objetivo({ empiezaEn: '2027-06-01', avances: [avance(2, '2027-06-10')] });
    expect(describirRitmo(o, JUNIO)).toBe('Vas a buen ritmo.');
  });

  it('antes de empezar, después del plazo y cumplido', () => {
    expect(describirRitmo(libros(0), '2026-12-28')).toBe(
      'Empieza en enero. Ahí vas a poder anotar.',
    );
    expect(describirRitmo(objetivo({ terminaEn: '2027-03-31' }), JUNIO)).toBe(
      'El plazo terminó el 31 mar.',
    );
    expect(describirRitmo(libros(12), JUNIO)).toBeNull();
    expect(describirRitmo(pasos(0, 0), JUNIO)).toBeNull();
  });
});

describe('panel', () => {
  it('enciende lo mismo que su tramo del vitral, con cualquier cantidad de vecinos', () => {
    const o = libros(7);
    const vecinos = [1, 2, 3].map((i) => objetivo({ id: `v${i}` }));
    for (let i = 0; i <= 3; i++) {
      const todos = [o, ...vecinos.slice(0, i)];
      const tramo = construirVitral(enVitral(todos)).vidrios.filter((v) => v.objetivoId === o.id);
      const panel = panelDe(o, todos);
      expect(panel.map((v) => v.encendido)).toEqual(tramo.map((v) => v.encendido));
    }
  });
});

describe('historial', () => {
  it('va de lo más nuevo a lo más viejo, con lo último anotado primero', () => {
    const o = objetivo({
      avances: [
        avance(2, '2027-05-04', 'Rayuela'),
        avance(1, '2027-06-21'),
        avance(3, '2027-06-21'),
      ],
    });
    expect(historial(o).map((r) => [r.dia, r.titulo, r.nota])).toEqual([
      ['21 jun', '+3 libros', null],
      ['21 jun', '+1', null],
      ['4 may', '+2 libros', 'Rayuela'],
    ]);
  });

  it('en pasos muestra solo los hechos', () => {
    expect(historial(pasos(2)).map((r) => r.titulo)).toEqual(['Paso 1', 'Paso 0']);
  });
});

describe('corregir', () => {
  it('edita un avance sin duplicarlo ni moverlo', () => {
    const o = objetivo({ avances: [avance(1.5, '2027-02-01', 'Uno'), avance(1)] });
    const [primero, segundo] = o.avances;
    const a = anotacionDe(o, primero.id)!;
    expect(a).toMatchObject({ valor: '1,5', fecha: '2027-02-01', nota: 'Uno' });
    expect(aplicar(o, { ...a, valor: '2' }).avances).toEqual([{ ...primero, valor: 2 }, segundo]);
  });

  it('quita un avance o destilda un paso', () => {
    const o = libros(3);
    expect(progresoDe(quitar(o, o.avances[0].id))).toBe(0);
    expect(quitar(pasos(2), 'p1').pasos.map((p) => p.hechoEn !== null)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it('lo que no existe o no está hecho no se puede corregir', () => {
    expect(anotacionDe(libros(1), 'otro')).toBeNull();
    expect(anotacionDe(pasos(1), 'p3')).toBeNull();
  });
});
