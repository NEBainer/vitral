import { Component, computed, inject, input, resource, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { pideAvances, resumenAvance } from '../../dominio/anotar';
import { describirRitmo, historial, panelDe, titular } from '../../dominio/detalle';
import { diaCorto, hoyLocal } from '../../dominio/fechas';
import { NOMBRE_CATEGORIA, Objetivo } from '../../dominio/objetivo';
import { Boton } from '../../ui/boton/boton';
import { RegistroAvances } from '../avance/registro-avances';

/** Un objetivo: cómo viene y todo lo que se anotó, para corregirlo. */
@Component({
  selector: 'app-detalle',
  imports: [RouterLink, Boton, RegistroAvances],
  templateUrl: './detalle.html',
  styleUrl: './detalle.css',
})
export class Detalle {
  readonly id = input.required<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly hoy = hoyLocal();
  protected readonly registro = viewChild(RegistroAvances);

  protected readonly vista = resource({
    params: () => this.id(),
    loader: ({ params }) => this.traer(params),
  });
  protected readonly delAnio = computed(() =>
    this.vista.hasValue() ? (this.vista.value() ?? []) : [],
  );

  protected readonly datosVista = computed(() => {
    const o = this.delAnio().find((x) => x.id === this.id());
    if (!o) return null;
    const panel = panelDe(o, this.delAnio());
    const encendidos = panel.filter((v) => v.encendido).length;
    return {
      objetivo: o,
      contexto: `${NOMBRE_CATEGORIA[o.categoria]}, hasta el ${diaCorto(o.terminaEn)}`,
      panel,
      descripcion: `${encendidos} de ${panel.length} vidrios encendidos`,
      // Una sola fila de 5 o 6; con más, dos filas parejas.
      columnas: panel.length > 6 ? panel.length / 2 : panel.length,
      titular: titular(o),
      resumen: resumenAvance(o),
      ritmo: describirRitmo(o, this.hoy),
      historial: historial(o),
      activo: pideAvances(o, this.hoy),
    };
  });

  protected reemplazar(objetivo: Objetivo): void {
    this.vista.update((lista) => lista?.map((o) => (o.id === objetivo.id ? objetivo : o)));
  }

  /** Trae el año completo: cuántos vidrios tiene el tramo depende de los vecinos. */
  private async traer(id: string): Promise<Objetivo[]> {
    const objetivo = await this.datos.traer(id);
    return objetivo ? this.datos.traerAnio(objetivo.anio) : [];
  }
}
