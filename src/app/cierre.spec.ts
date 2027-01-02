import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { DatosObjetivos } from './datos/objetivos';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';
import { Objetivo } from './dominio/objetivo';
import { Cierre } from './dominio/tipos';
import { Avisos } from './ui/aviso/aviso';
import { Sonidos } from './ui/sonido/sonido';

const libros: Objetivo = {
  id: 'libros',
  anio: 2027,
  categoria: 'personal',
  titulo: 'Leer 12 libros',
  porQue: '',
  medicion: { tipo: 'cantidad', meta: 12 },
  unidad: 'libros',
  empiezaEn: '2027-01-01',
  terminaEn: '2027-12-31',
  dificultad: null,
  cierre: null,
  aprendizaje: null,
  avances: [{ id: 'a1', fecha: '2027-05-01', valor: 9, nota: null }],
  pasos: [],
};
const cuotas: Objetivo = {
  ...libros,
  id: 'cuotas',
  categoria: 'finanzas',
  titulo: 'Pagar 6 cuotas',
  medicion: { tipo: 'cantidad', meta: 6 },
  unidad: 'cuotas',
  avances: [{ id: 'a2', fecha: '2027-05-01', valor: 6, nota: null }],
};
const cerrado = (o: Objetivo, cierre: Cierre, aprendizaje: string | null = null): Objetivo => ({
  ...o,
  cierre,
  aprendizaje,
});

describe('cierre y años', () => {
  let harness: RouterTestingHarness;
  let lista: Objetivo[];
  let respuesta: string | null;
  const sonidos = { silenciado: () => false, preparar: vi.fn(), tocar: vi.fn(), alternar: vi.fn() };
  const guardarCierre = vi.fn();
  const reabrir = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 11, 10, 12) });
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
    guardarCierre.mockImplementation(async () => respuesta);
    reabrir.mockImplementation(async () => respuesta);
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
            traerTodos: async () => lista,
            guardarCierre,
            reabrir,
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
  const listo = () => harness.fixture.whenStable();
  const url = () => TestBed.inject(Router).url;
  const abrir = async (direccion: string, ...objetivos: Objetivo[]) => {
    lista = objetivos;
    harness = await RouterTestingHarness.create(direccion);
    await listo();
  };
  const boton = (rotulo: string) =>
    [...raiz().querySelectorAll<HTMLElement>('main button, main a')].find(
      (e) => e.textContent!.replace(/\s+/g, ' ').trim() === rotulo,
    )!;
  const tocar = async (rotulo: string) => {
    boton(rotulo).click();
    await listo();
  };
  const opcion = (rotulo: string) =>
    [...raiz().querySelectorAll('label')]
      .find((l) => l.textContent!.trim() === rotulo)!
      .querySelector('input')!;
  const elegir = async (rotulo: string) => {
    opcion(rotulo).click();
    await listo();
  };
  const escribir = async (valor: string) => {
    const campo = raiz().querySelector<HTMLTextAreaElement>('textarea')!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    await listo();
  };

  it('recorre todo y al final cierra el año', async () => {
    await abrir('/cierre/2027', libros, cuotas);
    expect(texto()).toContain('Cierre de 2027, objetivo 1 de 2');
    expect(texto()).toContain('Pagar 6 cuotas');
    expect(opcion('Lo cumplí').checked).toBe(true);
    await tocar('Guardar y seguir');
    expect(texto()).toContain('Llegaste a 9 de 12 libros. ¿Cómo lo cerrás?');
    expect(sonidos.tocar).not.toHaveBeenCalled();
    await elegir('Quedó a medias');
    await escribir('Funcionó antes de dormir.');
    await tocar('Guardar y seguir');
    expect(guardarCierre.mock.calls).toEqual([
      ['cuotas', 'cumplido', ''],
      ['libros', 'a_medias', 'Funcionó antes de dormir.'],
    ]);
    expect(sonidos.tocar).toHaveBeenCalledExactlyOnceWith('cierre-de-ano');
    expect(texto()).toContain('Cerraste 2027');
    expect(texto()).toContain('1 de 2 cumplidos');
  });

  it('retoma en el primero sin cerrar, y volver muestra lo elegido', async () => {
    await abrir('/cierre/2027', libros, cerrado(cuotas, 'no_se_dio', 'Otro año.'));
    expect(texto()).toContain('objetivo 2 de 2');
    await escribir('Sin terminar');
    raiz().querySelector<HTMLElement>('.volver')!.click();
    await listo();
    expect(opcion('No se dio').checked).toBe(true);
    expect(raiz().querySelector('textarea')!.value).toBe('Otro año.');
    await tocar('Guardar y seguir');
    expect(raiz().querySelector('textarea')!.value).toBe('Sin terminar');
  });

  it('pide elegir, y si falla la red no pierde nada', async () => {
    await abrir('/cierre/2027', libros);
    await tocar('Guardar y seguir');
    expect(texto()).toContain('Elegí cómo lo cerrás.');
    expect(guardarCierre).not.toHaveBeenCalled();
    respuesta = 'No hay conexión.';
    await elegir('No se dio');
    await escribir('Lo que aprendí');
    boton('Guardar y seguir').click();
    boton('Guardar y seguir').click();
    await listo();
    expect(guardarCierre).toHaveBeenCalledTimes(1);
    expect(texto()).toContain('No hay conexión.');
    expect(raiz().querySelector('textarea')!.value).toBe('Lo que aprendí');
    expect(opcion('No se dio').checked).toBe(true);
  });

  it('dejarlo por la mitad guarda lo escrito, y sin red deja salir igual', async () => {
    await abrir('/cierre/2027', libros);
    await escribir('Una idea');
    respuesta = 'No hay conexión.';
    await tocar('Seguir otro día');
    expect(guardarCierre).toHaveBeenCalledWith('libros', null, 'Una idea');
    expect(url()).toBe('/cierre/2027');
    await tocar('Salir sin guardar');
    expect(url()).toBe('/anios/2027');
  });

  it('antes de diciembre no se cierra ni se ofrece', async () => {
    vi.setSystemTime(new Date(2027, 10, 30, 12));
    await abrir('/cierre/2027', libros);
    expect(texto()).toContain('desde el 1 de diciembre');
    await harness.navigateByUrl('/');
    await listo();
    expect(boton('Cerrar 2027')).toBeUndefined();
  });

  it('el inicio ofrece cerrar, y con todo cerrado deja de pedir avances', async () => {
    await abrir('/', libros);
    expect(boton('Cerrar 2027').getAttribute('href')).toBe('/cierre/2027');
    expect(boton('Anotar avance')).toBeDefined();
    lista = [cerrado(libros, 'cumplido')];
    await harness.navigateByUrl('/anios');
    await harness.navigateByUrl('/');
    await listo();
    expect(texto()).toContain('Cerraste 2027: 1 de 1 cumplido.');
    expect(boton('Anotar avance')).toBeUndefined();
    expect(boton('Ver mi 2027')).toBeDefined();
  });

  it('con el año cerrado, el inicio pasa al próximo si ya tiene objetivos', async () => {
    await abrir('/', cerrado(libros, 'cumplido'), { ...libros, id: 'otro', anio: 2028 });
    expect(raiz().querySelector('h1')!.textContent).toBe('2028');
  });

  it('la galería muestra un vitral por año', async () => {
    await abrir('/anios', cerrado(libros, 'cumplido'), { ...cuotas, anio: 2028 });
    const anios = [...raiz().querySelectorAll('li')].map((l) =>
      l.textContent!.replace(/\s+/g, ' ').trim(),
    );
    expect(anios).toHaveLength(2);
    expect(anios[0]).toMatch(/2028.*1 objetivo para empezar/);
    expect(anios[1]).toMatch(/2027.*1 de 1 cumplido/);
    expect(texto()).toContain('Ingresaste como ana@ejemplo.com');
  });

  it('la galería ofrece cargar un año anterior', async () => {
    await abrir('/anios', libros);
    const enlace = boton('Agregar un año anterior');
    expect(enlace.getAttribute('href')).toBe('/objetivos/nuevo?anio=2026');
  });

  it('un año anterior permite sumar objetivos hasta que se cierra', async () => {
    await abrir('/anios/2025', { ...libros, anio: 2025 });
    expect(boton('Agregar objetivo').getAttribute('href')).toBe('/objetivos/nuevo?anio=2025');
    expect(boton('Cerrar 2025')).toBeDefined();
    lista = [{ ...cerrado(libros, 'cumplido'), anio: 2025 }];
    await harness.navigateByUrl('/anios');
    await harness.navigateByUrl('/anios/2025');
    await listo();
    expect(boton('Agregar objetivo')).toBeUndefined();
  });

  it('un año cerrado muestra lo que dejó y se puede reabrir', async () => {
    const descartado = cerrado(cuotas, 'ya_no_era_para_mi');
    await abrir('/anios/2027', cerrado(libros, 'a_medias', 'Con fecha fija.'), descartado);
    expect(texto()).toContain('Quedó a medias · 9 de 12 libros');
    expect(texto()).toContain('«Con fecha fija.»');
    await tocar('Reabrir 2027');
    respuesta = 'No hay conexión.';
    await tocar('Reabrir');
    expect(texto()).toContain('No hay conexión.');
    respuesta = null;
    await tocar('Reabrir');
    // Lo que se descartó durante el año sigue descartado.
    expect(reabrir).toHaveBeenLastCalledWith(['libros']);
    expect(boton('Cerrar 2027')).toBeDefined();
    expect(texto()).toContain('Con fecha fija.');
  });

  it('exporta el año a un archivo', async () => {
    let archivo: Blob | undefined;
    URL.createObjectURL = (b) => ((archivo = b as Blob), 'blob:prueba');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await abrir('/anios/2027', libros);
    boton('Exportar 2027').dispatchEvent(new MouseEvent('click'));
    await listo();
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('vitral-2027.json');
    expect(archivo!.type).toBe('application/json');
    expect(TestBed.inject(Avisos).mensaje()?.texto).toBe('Descargando vitral-2027.json');
    click.mockRestore();
  });

  it('"Ya no es para mí" cierra uno en cualquier momento, y se reabre', async () => {
    vi.setSystemTime(new Date(2027, 2, 10, 12));
    await abrir('/objetivos/libros', libros, cuotas);
    await tocar('Ya no es para mí');
    await escribir('No era el año.');
    await tocar('Cerrar objetivo');
    expect(guardarCierre).toHaveBeenCalledWith('libros', 'ya_no_era_para_mi', 'No era el año.');
    expect(texto()).toContain('Ya no era para mí');
    expect(texto()).toContain('No era el año.');
    expect(texto()).not.toContain('Te falta');
    expect(boton('Anotar avance')).toBeUndefined();
    expect(boton('Editar objetivo')).toBeUndefined();
    expect(raiz().querySelector<HTMLButtonElement>('li button')!.disabled).toBe(true);
    await tocar('Reabrir objetivo');
    expect(reabrir).toHaveBeenCalledWith(['libros']);
    expect(boton('Anotar avance')).toBeDefined();
  });

  it('un objetivo cerrado no se edita por la dirección', async () => {
    await abrir('/objetivos/libros/editar', cerrado(libros, 'cumplido'));
    expect(url()).toBe('/objetivos/libros');
  });

  it('en un año cerrado la lista no ofrece sumar objetivos', async () => {
    await abrir('/objetivos', cerrado(libros, 'cumplido'));
    expect(texto()).toContain('Cerraste 2027.');
    expect(boton('Nuevo objetivo')).toBeUndefined();
    expect(boton('Agregar')).toBeUndefined();
  });
});
