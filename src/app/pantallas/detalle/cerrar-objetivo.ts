import { Component, inject, output, signal, viewChild } from '@angular/core';
import { DatosObjetivos } from '../../datos/objetivos';
import { Objetivo } from '../../dominio/objetivo';
import { Boton } from '../../ui/boton/boton';
import { Hoja } from '../../ui/hoja/hoja';

/** "Ya no era para mí": se puede usar en cualquier momento del año. */
@Component({
  selector: 'app-cerrar-objetivo',
  imports: [Boton, Hoja],
  template: `
    <app-hoja titulo="Cerrar objetivo" [ocupada]="guardando()">
      <form novalidate (submit)="guardar($event)">
        <p class="ayuda">
          Queda en tu vitral como «Ya no era para mí», con lo que hiciste, y deja de pedir avances.
          Lo podés reabrir.
        </p>
        <div class="campo">
          <label for="me-llevo">¿Qué te llevás? (opcional)</label>
          <textarea
            id="me-llevo"
            rows="3"
            maxlength="1000"
            [value]="aprendizaje()"
            [readOnly]="guardando()"
            (input)="aprendizaje.set(texto($event))"
          ></textarea>
        </div>
        @if (error(); as mensaje) {
          <p class="error" role="alert">{{ mensaje }}</p>
        }
        <button appBoton type="submit" [disabled]="guardando()">
          {{ guardando() ? 'Cerrando…' : 'Cerrar objetivo' }}
        </button>
      </form>
    </app-hoja>
  `,
  styles: `
    form {
      display: grid;
      gap: var(--e-grupo);
      margin-top: var(--e-relacionado);
    }
  `,
})
export class CerrarObjetivo {
  readonly cerrado = output<Objetivo>();

  private readonly datos = inject(DatosObjetivos);
  private readonly hoja = viewChild.required(Hoja);
  private readonly objetivo = signal<Objetivo | null>(null);
  protected readonly aprendizaje = signal('');
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  abrir(objetivo: Objetivo): void {
    this.objetivo.set(objetivo);
    this.aprendizaje.set(objetivo.aprendizaje ?? '');
    this.error.set(null);
    this.hoja().abrir();
  }

  protected texto(evento: Event): string {
    return (evento.target as HTMLTextAreaElement).value;
  }

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    const o = this.objetivo();
    if (this.guardando() || !o) return;
    this.guardando.set(true);
    this.error.set(null);
    const aprendizaje = this.aprendizaje().trim();
    const error = await this.datos.guardarCierre(o.id, 'ya_no_era_para_mi', aprendizaje);
    this.guardando.set(false);
    if (error) {
      this.error.set(error);
      return;
    }
    this.hoja().cerrar();
    this.cerrado.emit({
      ...o,
      cierre: 'ya_no_era_para_mi',
      aprendizaje: aprendizaje || null,
    });
  }
}
