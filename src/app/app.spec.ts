import { formatDate, formatNumber } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { SUPABASE } from './datos/supabase';
import { SESION_DE_PRUEBA, SupabaseFalso } from './datos/supabase-falso';

describe('base de la app', () => {
  beforeEach(() => {
    // Se usa la configuración real: si falta un provider, el test lo detecta.
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: SUPABASE, useValue: new SupabaseFalso(SESION_DE_PRUEBA) },
      ],
    });
  });

  const abrir = async (ruta: string) => {
    const harness = await RouterTestingHarness.create(ruta);
    await harness.fixture.whenStable();
    const raiz = harness.fixture.nativeElement as HTMLElement;
    const activos = [...raiz.querySelectorAll('nav a[aria-current="page"]')];
    return {
      titulo: raiz.querySelector('h1')?.textContent?.trim(),
      activos: activos.map((a) => a.textContent?.trim()),
      enlaces: raiz.querySelectorAll('nav a').length,
    };
  };

  it.each([
    { ruta: '/', titulo: String(new Date().getFullYear()), activo: 'Este año' },
    { ruta: '/objetivos', titulo: 'Objetivos', activo: 'Objetivos' },
    { ruta: '/anios', titulo: 'Tus años', activo: 'Años' },
  ])('$ruta muestra su pantalla y marca solo su enlace', async ({ ruta, titulo, activo }) => {
    const pantalla = await abrir(ruta);
    expect(pantalla.titulo).toBe(titulo);
    expect(pantalla.enlaces).toBe(3);
    expect(pantalla.activos).toEqual([activo]);
    expect(TestBed.inject(Title).getTitle()).toBe(`${activo} | Vitral`);
  });

  it('una ruta que no existe lleva a Este año', async () => {
    expect((await abrir('/no-existe')).activos).toEqual(['Este año']);
  });

  it('números y fechas salen en formato es-AR', () => {
    const locale = TestBed.inject(LOCALE_ID);
    expect(locale).toBe('es-AR');
    expect(formatNumber(1234567.5, locale)).toBe('1.234.567,5');
    expect(formatDate('2027-12-31', "d 'de' MMMM", locale)).toBe('31 de diciembre');
  });
});
