import { Component, computed, input } from '@angular/core';
import { construirVitral, ObjetivoEnVitral, VIEWBOX } from '../../dominio/vitral';

/** Dibuja el vitral de un año. Las formas y los colores los decide el dominio. */
@Component({
  selector: 'app-vitral',
  template: `
    <svg [attr.viewBox]="viewBox" role="img" [attr.aria-label]="descripcion()">
      <!-- La clave es estable: al encenderse, cambia el color del mismo vidrio y se ve la transición. -->
      @for (vidrio of vitral().vidrios; track vidrio.clave) {
        <path class="vidrio" [attr.d]="vidrio.d" [style.fill]="vidrio.relleno" />
      }
      @for (plomo of vitral().plomos; track plomo.clave) {
        <path class="plomo" [attr.d]="plomo.d" [attr.stroke-width]="plomo.grosor" />
      }
      <circle cx="160" cy="160" r="25" [class.completo]="vitral().completo" />
    </svg>
  `,
  styleUrl: './vitral.css',
})
export class Vitral {
  readonly objetivos = input.required<readonly ObjetivoEnVitral[]>();
  protected readonly viewBox = VIEWBOX;
  protected readonly vitral = computed(() => construirVitral(this.objetivos()));
  protected readonly descripcion = computed(
    () => `Vitral: ${this.vitral().encendidos} de ${this.vitral().total} vidrios encendidos`,
  );
}
