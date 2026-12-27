import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sesion } from './datos/sesion';
import { Aviso } from './ui/aviso/aviso';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Aviso],
  template: `
    @if (sesion.cargando()) {
      <p class="cargando" role="status">Cargando…</p>
    }
    <router-outlet />
    <app-aviso />
  `,
  styles: `
    .cargando {
      padding: var(--e-seccion) var(--margen);
      color: var(--tinta-suave);
    }
  `,
})
export class App {
  protected readonly sesion = inject(Sesion);
}
