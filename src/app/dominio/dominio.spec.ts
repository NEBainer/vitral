import { describe, expect, it } from 'vitest';
import { calcularProgreso, clavePeriodo } from './progreso';
import { sonidoDeAvance } from './sonidos';
import { construirVitral, ObjetivoEnVitral, vidriosEncendidos } from './vitral';

const av = (fecha: string, valor = 1) => ({ fecha, valor });

describe('progreso', () => {
  it('cantidad: suma los avances', () => {
    const m = { tipo: 'cantidad', meta: 10 } as const;
    expect(calcularProgreso(m, [])).toBe(0);
    expect(calcularProgreso(m, [av('2027-01-05', 3), av('2027-02-05', 2)])).toBe(0.5);
    expect(calcularProgreso(m, [av('2027-01-05', 12)])).toBe(1);
  });

  it('las semanas van de lunes a domingo, también al cruzar de año', () => {
    expect(clavePeriodo('2027-01-03', 'semana')).toBe('2026-12-28');
    expect(clavePeriodo('2027-01-04', 'semana')).toBe('2027-01-04');
  });

  it('frecuencia: una semana a medias suma su parte', () => {
    const m = { tipo: 'frecuencia', meta: 2, veces: 4, periodo: 'semana' } as const;
    expect(calcularProgreso(m, [av('2027-01-04'), av('2027-01-06')])).toBe(0.25);
  });

  it('frecuencia: entrenar de más una semana no compensa otra', () => {
    const m = { tipo: 'frecuencia', meta: 2, veces: 2, periodo: 'semana' } as const;
    expect(calcularProgreso(m, [av('2027-01-04', 7)])).toBe(0.5);
  });

  it('frecuencia: muchas semanas a medias no alcanzan para cumplir', () => {
    const m = { tipo: 'frecuencia', meta: 1, veces: 2, periodo: 'semana' } as const;
    const medias = [av('2027-01-04'), av('2027-01-11'), av('2027-01-18')];
    expect(calcularProgreso(m, medias)).toBeLessThan(1);
    expect(calcularProgreso(m, [...medias, av('2027-01-19')])).toBe(1);
  });

  it('cambio: sirve para bajar y un retroceso no resta', () => {
    const m = { tipo: 'cambio', inicial: 100, meta: 80 } as const;
    expect(calcularProgreso(m, [av('2027-02-01', 90), av('2027-03-01', 95)])).toBe(0.5);
    expect(calcularProgreso(m, [av('2027-02-01', 104)])).toBe(0);
    expect(calcularProgreso(m, [av('2027-02-01', 79)])).toBe(1);
  });

  it('pasos: cuenta los hechos', () => {
    const m = { tipo: 'pasos' } as const;
    expect(calcularProgreso(m, [], [])).toBe(0);
    expect(calcularProgreso(m, [], [{ hechoEn: '2027-01-10' }, { hechoEn: null }])).toBe(0.5);
  });
});

describe('vitral', () => {
  const obj = (id: string, categoria: ObjetivoEnVitral['categoria'], progreso = 0) => ({
    id,
    categoria,
    progreso,
  });

  it('el primer avance enciende un vidrio y el último espera al final', () => {
    expect(vidriosEncendidos(0, 5)).toBe(0);
    expect(vidriosEncendidos(0.001, 5)).toBe(1);
    expect(vidriosEncendidos(0.999, 5)).toBe(4);
    expect(vidriosEncendidos(1, 5)).toBe(5);
  });

  it('reparte los vidrios según la cantidad de objetivos', () => {
    const v = construirVitral([
      obj('a', 'finanzas', 1),
      obj('b', 'finanzas'),
      obj('c', 'finanzas'),
      obj('d', 'personal'),
    ]);
    expect(v.total).toBe(3 * 6 + 12);
    expect(v.encendidos).toBe(6);
    expect(v.completo).toBe(false);
  });

  it('sin objetivos dibuja el vitral apagado', () => {
    const v = construirVitral([]);
    expect(v.vidrios).toHaveLength(60);
    expect(v.total).toBe(0);
    expect(v.completo).toBe(false);
  });

  const enBienestar = (cantidad: number) =>
    Array.from({ length: cantidad }, (_, i) => obj(`o${i}`, 'bienestar'));

  it('las claves no se repiten y se rechaza un noveno objetivo', () => {
    const claves = construirVitral(enBienestar(8)).vidrios.map((x) => x.clave);
    expect(new Set(claves).size).toBe(claves.length);
    expect(() => construirVitral(enBienestar(9))).toThrow();
  });

  it.each([4, 5, 6, 7, 8])('con %i en una categoría, cada uno tiene 5 vidrios', (cantidad) => {
    expect(construirVitral(enBienestar(cantidad)).total).toBe(cantidad * 5);
  });

  it('con más de 4, la línea entre objetivos se afina para no tapar los vidrios', () => {
    const entreObjetivos = (cantidad: number) =>
      construirVitral(enBienestar(cantidad)).plomos.find((p) => p.clave === 'bienestar-1')!.grosor;
    expect(entreObjetivos(4)).toBe(4);
    // Junto al centro, con 8, cada tramo mide 3,9.
    expect(entreObjetivos(5)).toBeLessThan(3.9);
    expect(entreObjetivos(8)).toBeLessThan(3.9);
  });
});

describe('sonidos', () => {
  const base = {
    categoria: 'personal',
    vidriosAntes: 2,
    vidriosDespues: 2,
    cumplido: false,
  } as const;
  it('suena el logro más grande', () => {
    expect(sonidoDeAvance(base)).toBe('avance');
    expect(sonidoDeAvance({ ...base, vidriosDespues: 3 })).toBe('vidrio-personal');
    expect(sonidoDeAvance({ ...base, vidriosDespues: 3, cumplido: true })).toBe(
      'objetivo-cumplido',
    );
  });
});
