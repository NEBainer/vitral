import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Sesion } from '../../datos/sesion';
import { Navegacion } from '../navegacion/navegacion';

/** Estructura de las pantallas principales: navegación y contenido. */
@Component({
  selector: 'app-marco',
  imports: [RouterOutlet, Navegacion],
  template: `
    <app-navegacion />
    <main><router-outlet /></main>
  `,
  styleUrl: './marco.css',
})
export class Marco {
  constructor() {
    const [sesion, router] = [inject(Sesion), inject(Router)];
    // El guard solo mira al navegar. Esto cubre salir o perder la sesión estando adentro.
    effect(() => {
      if (!sesion.activa()) router.navigateByUrl('/ingresar');
    });
  }
}
