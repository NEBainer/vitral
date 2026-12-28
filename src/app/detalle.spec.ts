import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { DatosObjetivos } from './datos/objetivos';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';
import { Objetivo } from './dominio/objetivo';
import { Avisos } from './ui/aviso/aviso';
import { Sonidos } from './ui/sonido/sonido';

const libros: Objetivo = {
  id: 'libros',
  anio: 2027,
  categoria: 'personal',
  titulo: 'Leer 12 libros',
  porQue: 'Me hace bien.',
  medicion: { tipo: 'cantidad', meta: 12 },
  unidad: 'libros',
  empiezaEn: '2027-01-01',
  terminaEn: '2027-12-31',
  dificultad: null,
  cierre: null,
  aprendizaje: null,
  avances: [
    { id: 'a1', fecha: '2027-01-20', valor: 1, nota: 'Rayuela' },
    { id: 'a2', fecha: '2027-03-05', valor: 2, nota: null },
  ],
  pasos: [],
};
const examen: Objetivo = {
  ...libros,
  id: 'examen',
  categoria: 'profesional',
  titulo: 'Rendir una certificación',
  medicion: { tipo: 'pasos' },
  avances: [],
  pasos: [
    { id: 'p1', titulo: 'Anotarme', hechoEn: '2027-02-01', nota: null },
    { id: 'p2', titulo: 'Rendir', hechoEn: null, nota: null },
  ],
};

describe('detalle de un objetivo', () => {
  let harness: RouterTestingHarness;
  let lista: Objetivo[];
  let respuesta: string | null;
  const guardar = vi.fn();
  const sonidos = { silenciado: () => false, preparar: vi.fn(), tocar: vi.fn(), alternar: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 2, 10, 12) });
    // jsdom todavía no implementa showModal ni close.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    respuesta = null;
    vi.clearAllMocks();
    guardar.mockReset().mockImplementation(async () => respuesta);
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: SUPABASE, useValue: new SupabaseFalso(SESION_DE_PRUEBA) },
        { provide: Sonidos, useValue: sonidos },
        {
          provide: DatosObjetivos,
          useValue: {
            traer: async (id: string) => lista.find((o) => o.id === id) ?? null,
            traerAnio: async (anio: number) => lista.filter((o) => o.anio === anio),
            guardarAvance: guardar,
          },
        },
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const raiz = () => harness.fixture.nativeElement as HTMLElement;
  const texto = () => raiz().querySelector('main')!.textContent!.replace(/\s+/g, ' ');
  const hoja = () => raiz().querySelector<HTMLDialogElement>('app-anotar-avance dialog')!;
  const listo = () => harness.fixture.whenStable();
  const abrir = async (id: string, ...objetivos: Objetivo[]) => {
    lista = objetivos;
    harness = await RouterTestingHarness.create(`/objetivos/${id}`);
    await listo();
  };
  const boton = (rotulo: string) =>
    [...raiz().querySelectorAll<HTMLElement>('button')].find(
      (e) => e.textContent!.trim() === rotulo,
    )!;
  const tocar = async (rotulo: string) => {
    boton(rotulo).click();
    await listo();
  };
  const filas = () => [...raiz().querySelectorAll<HTMLButtonElement>('li button')];
  const tocarFila = async (i: number) => {
    filas()[i].click();
    await listo();
  };
  const escribir = async (selector: string, valor: string) => {
    const campo = raiz().querySelector<HTMLInputElement>(selector)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('change'));
    await listo();
  };
  const aviso = () => TestBed.inject(Avisos).mensaje();

  it('muestra lo hecho, el ritmo y el historial', async () => {
    await abrir('libros', libros, examen);
    expect(texto()).toContain('Llevás 3 libros');
    expect(texto()).toContain('3 de 12 libros');
    expect(texto()).toContain('Vas adelante: a esta altura, el ritmo parejo es 2.');
    expect(raiz().querySelector('.panel')!.getAttribute('aria-label')).toBe(
      '3 de 12 vidrios encendidos',
    );
    expect(filas().map((f) => f.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      '5 mar+2 librosEditar',
      '20 ene+1RayuelaEditar',
    ]);
  });

  it('anota en este objetivo, sin volver a elegirlo', async () => {
    await abrir('libros', libros, examen);
    await tocar('Anotar avance');
    expect(hoja().open).toBe(true);
    expect(hoja().querySelector('input[type="radio"]')).toBeNull();
    await tocar('Guardar avance');
    expect(texto()).toContain('Llevás 4 libros');
    expect(filas()).toHaveLength(3);
  });

  it('corrige un avance y se puede deshacer', async () => {
    await abrir('libros', libros);
    await tocarFila(1);
    expect(raiz().querySelector<HTMLInputElement>('#nota')!.value).toBe('Rayuela');
    await escribir('#valor', '3');
    await escribir('#fecha', '2027-01-25');
    await tocar('Guardar cambios');
    expect(guardar.mock.calls[0][1].avances).toEqual([
      { id: 'a1', fecha: '2027-01-25', valor: 3, nota: 'Rayuela' },
      libros.avances[1],
    ]);
    expect(texto()).toContain('Llevás 5 libros');
    aviso()!.accion!.hacer();
    await listo();
    expect(texto()).toContain('Llevás 3 libros');
    expect(aviso()?.texto).toBe('Cambio deshecho');
  });

  it('elimina un avance, y deshacer lo devuelve igual', async () => {
    await abrir('libros', libros);
    await tocarFila(0);
    await tocar('Eliminar avance');
    expect(hoja().open).toBe(false);
    expect(filas()).toHaveLength(1);
    expect(aviso()?.texto).toBe('Avance eliminado');
    aviso()!.accion!.hacer();
    await listo();
    expect(guardar.mock.calls[1][1]).toEqual(libros);
    expect(filas()).toHaveLength(2);
  });

  it('si falla al eliminar, la hoja queda abierta y no se pierde nada', async () => {
    await abrir('libros', libros);
    await tocarFila(0);
    respuesta = 'No hay conexión.';
    boton('Eliminar avance').click();
    boton('Eliminar avance').click();
    await listo();
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(hoja().open).toBe(true);
    expect(hoja().textContent).toContain('No hay conexión.');
    expect(filas()).toHaveLength(2);
    expect(boton('Eliminar avance').hasAttribute('disabled')).toBe(false);
  });

  it('en pasos se corrige la nota sin tocar los demás, y eliminar lo destilda', async () => {
    await abrir('examen', examen);
    await tocarFila(0);
    expect(hoja().querySelector('input[type="checkbox"]')).toBeNull();
    await escribir('#nota', 'Por la web');
    await tocar('Guardar cambios');
    expect(guardar.mock.calls[0][1].pasos).toEqual([
      { ...examen.pasos[0], nota: 'Por la web' },
      examen.pasos[1],
    ]);
    await tocarFila(0);
    await tocar('Eliminar avance');
    expect(filas()).toHaveLength(0);
    expect(texto()).toContain('Todo listo para el primer avance');
  });

  it('después de corregir, anotar uno nuevo empieza de cero', async () => {
    await abrir('libros', libros);
    await tocarFila(1);
    await tocar('Guardar cambios');
    await tocar('Anotar avance');
    expect(raiz().querySelector<HTMLInputElement>('#nota')!.value).toBe('');
    expect(boton('Eliminar avance')).toBeUndefined();
  });

  it('si no empezó, no pide avances', async () => {
    await abrir('libros', { ...libros, empiezaEn: '2027-04-01', avances: [] });
    expect(texto()).toContain('Empieza en abril. Ahí vas a poder anotar.');
    expect(boton('Anotar avance')).toBeUndefined();
  });

  it('avisa si no existe', async () => {
    await abrir('otro', libros);
    expect(texto()).toContain('Este objetivo no existe');
    expect(TestBed.inject(Router).url).toBe('/objetivos/otro');
  });

  it('al cumplir celebra, y el botón dice adónde vuelve', async () => {
    const fiesta = () => raiz().querySelector<HTMLDialogElement>('app-celebracion dialog')!;
    await abrir('libros', libros);
    await tocarFila(1);
    await tocar('Eliminar avance');
    await tocar('Anotar avance');
    await escribir('#valor', '10');
    await tocar('Guardar avance');
    expect(fiesta().open).toBe(true);
    expect(aviso()).toBeNull();
    await tocar('Volver al objetivo');
    expect(fiesta().open).toBe(false);
    expect(texto()).toContain('Objetivo cumplido');
    expect(aviso()?.accion?.texto).toBe('Deshacer');
  });
});
