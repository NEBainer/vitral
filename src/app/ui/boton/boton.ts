import { Component, input } from '@angular/core';

/** Se aplica sobre un `<button>` o `<a>` nativo para no perder teclado, foco ni `type`. */
@Component({
  selector: 'button[appBoton], a[appBoton]',
  template: '<ng-content />',
  styleUrl: './boton.css',
  host: { '[class]': 'variante()' },
})
export class Boton {
  readonly variante = input<
    'primario' | 'neutro' | 'claro' | 'peligro' | 'texto' | 'texto-peligro'
  >('primario');
}
