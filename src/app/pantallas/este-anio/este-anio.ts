import { Component } from '@angular/core';

@Component({
  selector: 'app-este-anio',
  template: `
    <h1>{{ anio }}</h1>
    <p>Acá va a estar tu vitral.</p>
  `,
})
export class EsteAnio {
  /** Año local, no UTC: el 31 a la noche todavía es este año. */
  protected readonly anio = new Date().getFullYear();
}
