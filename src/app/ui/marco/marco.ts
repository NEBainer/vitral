import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
export class Marco {}
