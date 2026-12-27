import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sesion } from './datos/sesion';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (sesion.cargando()) {
      <p class="cargando" role="status">Cargando…</p>
    }
    <router-outlet />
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
