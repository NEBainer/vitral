import {
  Borrador,
  borradorDe,
  borradorNuevo,
  conAnio,
  empiezaEnNegativo,
  erroresPaso1,
  erroresPaso2,
  medicionDe,
  periodosDe,
  periodosSugeridos,
  smart,
} from './borrador';
import { aniosParaCargar, aniosParaElegir, hoyLocal } from './fechas';
import { leerNumero } from './numeros';
import {
  avancesQuePierde,
  describirMeta,
  describirPerdida,
  describirPlazo,
  Objetivo,
} from './objetivo';

const HOY = '2027-01-01';
const con = (cambios: Partial<Borrador>): Borrador => ({
  ...borradorNuevo('a', 2027, HOY),
  categoria: 'personal',
  titulo: 'Leer doce libros',
  ...cambios,
});

describe('año y fechas', () => {
  it('para elegir van del más nuevo al más viejo que acepta la base', () => {
    expect(aniosParaElegir('2022-03-10')).toEqual([2022, 2021, 2020]);
    expect(aniosParaElegir('2022-12-01')).toEqual([2023, 2022, 2021, 2020]);
  });

  it('desde diciembre se puede elegir también el próximo año', () => {
    expect(aniosParaCargar('2026-11-30')).toEqual([2026]);
    expect(aniosParaCargar('2026-12-01')).toEqual([2026, 2027]);
    expect(aniosParaCargar('2027-01-01')).toEqual([2027]);
  });

  it('hoy es el día local, también a la noche', () => {
    expect(hoyLocal(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });

  it('empieza hoy, o el 1 de enero si es del próximo año', () => {
    expect(borradorNuevo('a', 2026, '2026-12-27').empiezaEn).toBe('2026-12-27');
    const proximo = conAnio(borradorNuevo('a', 2026, '2026-12-27'), 2027, '2026-12-27');
    expect([proximo.empiezaEn, proximo.terminaEn]).toEqual(['2027-01-01', '2027-12-31']);
  });

  it('un objetivo futuro dice cuándo empieza', () => {
    const o = { empiezaEn: '2027-04-01', terminaEn: '2027-12-31' };
    expect(describirPlazo(o, '2027-01-10')).toBe('Empieza en abril');
    expect(describirPlazo(o, '2027-04-01')).toBe('Hasta el 31 dic');
  });
});

describe('números como se escriben acá', () => {
  it.each([
    ['12', 12],
    ['1.500', 1500],
    ['2.000.000,5', 2000000.5],
    ['1,5', 1.5],
    ['1.5', 1.5],
    ['-3', -3],
    ['', null],
    ['doce', null],
    ['1.50.0', null],
  ])('"%s" es %s', (texto, esperado) => expect(leerNumero(texto)).toBe(esperado));
});

describe('borrador', () => {
  it.each(['Dejar de gastar', 'no fumar', ' Evitar el azúcar', 'Parar de postergar', 'Abandonar'])(
    '"%s" sugiere escribirlo en positivo',
    (t) => expect(empiezaEnNegativo(t)).toBe(true),
  );

  it.each(['Novela terminada', 'Dejar lista la casa', 'Leer', 'Noé'])('"%s" no', (t) =>
    expect(empiezaEnNegativo(t)).toBe(false),
  );

  it('sugiere 40 semanas o 12 meses, y menos si el plazo es más corto', () => {
    const anio = { empiezaEn: '2027-01-01', terminaEn: '2027-12-31' };
    const medio = { empiezaEn: '2027-01-01', terminaEn: '2027-06-30' };
    expect(periodosSugeridos({ ...anio, periodo: 'semana' })).toBe(40);
    expect(periodosSugeridos({ ...anio, periodo: 'mes' })).toBe(12);
    expect(periodosSugeridos({ ...medio, periodo: 'semana' })).toBe(20);
    expect(periodosSugeridos({ ...medio, periodo: 'mes' })).toBe(6);
  });

  it('lo que la persona escribió le gana a la sugerencia', () => {
    expect(periodosDe(con({ tipo: 'frecuencia', periodos: '30' }))).toBe('30');
    expect(periodosDe(con({ tipo: 'frecuencia', periodos: '' }))).toBe('');
  });

  it('el paso 1 pide categoría y título', () => {
    expect(Object.keys(erroresPaso1(borradorNuevo('a', 2027, HOY)))).toEqual([
      'categoria',
      'titulo',
    ]);
    expect(erroresPaso1(con({}))).toEqual({});
  });

  it.each<[string, Partial<Borrador>, string[]]>([
    ['cantidad sin número', { tipo: 'cantidad' }, ['meta']],
    ['cantidad en cero', { tipo: 'cantidad', meta: '0' }, ['meta']],
    ['cantidad bien', { tipo: 'cantidad', meta: '12' }, []],
    ['cambio vacío', { tipo: 'cambio' }, ['inicial', 'meta']],
    ['cambio sin cambio', { tipo: 'cambio', inicial: '6', meta: '6' }, ['meta']],
    ['cambio para abajo', { tipo: 'cambio', inicial: '90', meta: '80' }, []],
    ['frecuencia sin veces', { tipo: 'frecuencia' }, ['veces']],
    ['frecuencia con decimales', { tipo: 'frecuencia', veces: '1,5' }, ['veces']],
    ['frecuencia sin semanas', { tipo: 'frecuencia', veces: '3', periodos: '' }, ['periodos']],
    ['frecuencia bien', { tipo: 'frecuencia', veces: '3' }, []],
    ['pasos en blanco', { tipo: 'pasos', pasos: [{ id: 'p', titulo: ' ' }] }, ['pasos']],
    ['pasos bien', { tipo: 'pasos', pasos: [{ id: 'p', titulo: 'Anotarme' }] }, []],
    [
      'termina antes',
      { meta: '1', empiezaEn: '2027-07-01', terminaEn: '2027-06-30' },
      ['terminaEn'],
    ],
    ['termina otro año', { meta: '1', terminaEn: '2028-01-01' }, ['terminaEn']],
  ])('paso 2, %s', (_nombre, cambios, campos) => {
    expect(Object.keys(erroresPaso2(con(cambios)))).toEqual(campos);
  });

  it('las letras SMART se encienden al responder', () => {
    const letras = (b: Borrador, paso: 1 | 2) =>
      smart(b, paso)
        .filter((x) => x.listo)
        .map((x) => x.letra)
        .join('');
    expect(letras(borradorNuevo('a', 2027, HOY), 1)).toBe('');
    expect(letras(con({ titulo: 'Dejar de gastar en delivery' }), 1)).toBe('');
    expect(letras(con({ porQue: 'Me hace bien' }), 1)).toBe('SR');
    expect(letras(con({ dificultad: 'muy_dificil', meta: '12' }), 2)).toBe('SMT');
    expect(letras(con({ dificultad: 'desafiante', meta: '12', porQue: 'Me hace bien' }), 2)).toBe(
      'SMART',
    );
  });

  it('editar y volver a guardar no cambia la medición', () => {
    const base: Objetivo = {
      id: 'a',
      anio: 2027,
      categoria: 'finanzas',
      titulo: 'Ejemplo',
      porQue: '',
      medicion: { tipo: 'pasos' },
      unidad: '',
      empiezaEn: '2027-01-01',
      terminaEn: '2027-12-31',
      dificultad: null,
      cierre: null,
      aprendizaje: null,
      avances: [],
      pasos: [],
    };
    for (const medicion of [
      { tipo: 'cantidad', meta: 1500.5 },
      { tipo: 'frecuencia', meta: 40, veces: 3, periodo: 'mes' },
      { tipo: 'cambio', inicial: 90, meta: 80 },
      { tipo: 'pasos' },
    ] as const) {
      expect(medicionDe(borradorDe({ ...base, medicion }))).toEqual(medicion);
    }
  });
});

describe('textos del objetivo', () => {
  const texto = (medicion: Objetivo['medicion'], unidad = '') =>
    describirMeta({
      medicion,
      unidad,
      pasos: [{ id: 'p', titulo: 'Uno', hechoEn: null, nota: null }],
    });

  it('describe la meta de cada tipo', () => {
    expect(texto({ tipo: 'cantidad', meta: 12 }, 'libros')).toBe('12 libros');
    expect(texto({ tipo: 'cantidad', meta: 2000000 }, '$')).toBe('$2.000.000');
    expect(texto({ tipo: 'frecuencia', meta: 40, veces: 3, periodo: 'semana' })).toBe(
      '3 veces por semana, 40 semanas',
    );
    expect(texto({ tipo: 'frecuencia', meta: 1, veces: 1, periodo: 'mes' })).toBe(
      '1 vez por mes, 1 mes',
    );
    expect(texto({ tipo: 'cambio', inicial: 6, meta: 12 }, 'dominadas')).toBe(
      'De 6 a 12 dominadas',
    );
    expect(texto({ tipo: 'pasos' })).toBe('1 paso');
  });

  it('al borrar dice cuántos avances se pierden, contando pasos hechos', () => {
    const pasos = [
      { id: 'p', titulo: 'Uno', hechoEn: '2027-01-02' },
      { id: 'q', titulo: 'Dos', hechoEn: null },
    ];
    expect(avancesQuePierde({ avances: [], pasos } as unknown as Objetivo)).toBe(1);
    expect(describirPerdida(0)).toContain('no tiene avances');
    expect(describirPerdida(1)).toContain('Se pierde 1 avance.');
    expect(describirPerdida(7)).toContain('Se pierden 7 avances.');
  });
});
