import { Component, inject, signal } from '@angular/core';
import { Sesion } from '../../datos/sesion';
import { Boton } from '../boton/boton';

/** Con qué cuenta se está usando la app y cómo salir. */
@Component({
  selector: 'app-cuenta',
  imports: [Boton],
  template: `
    <p>Ingresaste como {{ sesion.mail() }}</p>
    <button appBoton variante="texto" type="button" [disabled]="saliendo()" (click)="salir()">
      {{ saliendo() ? 'Cerrando sesión…' : 'Cerrar sesión' }}
    </button>
    @if (error(); as mensaje) {
      <p class="error" role="alert">{{ mensaje }}</p>
    }
  `,
  styleUrl: './cuenta.css',
})
export class Cuenta {
  protected readonly sesion = inject(Sesion);
  protected readonly saliendo = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async salir(): Promise<void> {
    this.saliendo.set(true);
    this.error.set(null);
    this.error.set(await this.sesion.salir());
    this.saliendo.set(false);
  }
}
