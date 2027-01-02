import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { enVitral } from '../../dominio/anotar';
import { agruparPorAnio, categoriaDestacada, resumenAnio } from '../../dominio/cierre';
import { hoyLocal } from '../../dominio/fechas';
import { Boton } from '../../ui/boton/boton';
import { Cuenta } from '../../ui/cuenta/cuenta';
import { Vitral } from '../../ui/vitral/vitral';

/** Galería: un vitral por año. */
@Component({
  selector: 'app-anios',
  imports: [RouterLink, Boton, Cuenta, Vitral],
  template: `
    <h1>Tus años</h1>
    @if (vista.isLoading()) {
      <p class="estado" role="status">Cargando tus años…</p>
    } @else if (vista.error(); as falla) {
      <div class="estado">
        <p role="alert">{{ falla.message }}</p>
        <button appBoton variante="neutro" type="button" (click)="vista.reload()">
          Probar de nuevo
        </button>
      </div>
    } @else if (anios().length === 0) {
      <div class="estado">
        <p>Acá va a quedar el vitral de cada año. El primero arranca con un objetivo.</p>
        <a appBoton routerLink="/objetivos/nuevo">Crear el primero</a>
      </div>
    } @else {
      <ul>
        @for (a of anios(); track a.anio) {
          <li>
            <a [routerLink]="['/anios', a.anio]">
              <app-vitral aria-hidden="true" [objetivos]="a.vitral" />
              <span class="anio">{{ a.anio }}</span>
              <span class="resumen">{{ a.resumen }}</span>
            </a>
          </li>
        }
      </ul>
      <div class="anterior">
        <a
          appBoton
          variante="texto"
          routerLink="/objetivos/nuevo"
          [queryParams]="{ anio: anterior }"
        >
          Agregar un año anterior
        </a>
      </div>
      @if (destacada(); as d) {
        <section>
          <h2>{{ d.titulo }}</h2>
          <p class="ayuda">{{ d.detalle }}</p>
        </section>
      }
    }
    <app-cuenta />
  `,
  styleUrl: './anios.css',
})
export class Anios {
  private readonly datos = inject(DatosObjetivos);
  private readonly hoy = hoyLocal();
  protected readonly anterior = Number(this.hoy.slice(0, 4)) - 1;
  protected readonly vista = resource({
    loader: async () => agruparPorAnio(await this.datos.traerTodos()),
  });
  private readonly grupos = computed(() => (this.vista.hasValue() ? this.vista.value() : []));
  protected readonly anios = computed(() =>
    this.grupos().map(({ anio, objetivos }) => ({
      anio,
      vitral: enVitral(objetivos),
      resumen: resumenAnio(anio, objetivos, this.hoy),
    })),
  );
  protected readonly destacada = computed(() => categoriaDestacada(this.grupos(), this.hoy));
}
