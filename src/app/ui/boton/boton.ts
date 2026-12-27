import { Component, input } from '@angular/core';

/** Se aplica sobre un `<button>` nativo para no perder teclado, foco ni `type`. */
@Component({
  selector: 'button[appBoton]',
  template: '<ng-content />',
  styleUrl: './boton.css',
  host: { '[class]': 'variante()' },
})
export class Boton {
  readonly variante = input<'primario' | 'texto'>('primario');
}
