import { Component, computed, inject, input, resource, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { pideAvances, resumenAvance } from '../../dominio/anotar';
import { describirRitmo, historial, panelDe, titular } from '../../dominio/detalle';
import { estaCerrado, NOMBRE_CIERRE } from '../../dominio/cierre';
import { aniosParaCargar, diaCorto, hoyLocal } from '../../dominio/fechas';
import { NOMBRE_CATEGORIA, Objetivo } from '../../dominio/objetivo';
import { Avisos } from '../../ui/aviso/aviso';
import { Boton } from '../../ui/boton/boton';
import { RegistroAvances } from '../avance/registro-avances';
import { CerrarObjetivo } from './cerrar-objetivo';

/** Un objetivo: cómo viene y todo lo que se anotó, para corregirlo. */
@Component({
  selector: 'app-detalle',
  imports: [RouterLink, Boton, CerrarObjetivo, RegistroAvances],
  templateUrl: './detalle.html',
  styleUrl: './detalle.css',
})
export class Detalle {
  readonly id = input.required<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly avisos = inject(Avisos);
  private readonly hoy = hoyLocal();
  protected readonly registro = viewChild(RegistroAvances);
  protected readonly cerrar = viewChild(CerrarObjetivo);
  protected readonly reabriendo = signal(false);
  protected readonly errorReabrir = signal<string | null>(null);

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
      // Cerrado, "te faltan 3" sería un reto: se dice cómo terminó.
      titular: o.cierre ? NOMBRE_CIERRE[o.cierre] : titular(o),
      resumen: resumenAvance(o),
      // Ya cerrado, comparar con el ritmo no aporta nada.
      ritmo: o.cierre ? null : describirRitmo(o, this.hoy),
      cerrado: o.cierre !== null,
      historial: historial(o),
      activo: pideAvances(o, this.hoy),
    };
  });
  /** Un año cerrado o que ya pasó se mira desde "Años"; los demás, desde "Objetivos". */
  protected readonly volver = computed(() => {
    const anio = this.delAnio()[0]?.anio;
    if (anio === undefined) return { ruta: ['/objetivos'], rotulo: 'Volver a objetivos' };
    return estaCerrado(anio, this.delAnio(), this.hoy) || !aniosParaCargar(this.hoy).includes(anio)
      ? { ruta: ['/anios', anio], rotulo: `Volver a ${anio}` }
      : { ruta: ['/objetivos'], rotulo: 'Volver a objetivos', consulta: { anio } };
  });

  protected alCerrar(objetivo: Objetivo): void {
    this.reemplazar(objetivo);
    this.avisos.mostrar('Objetivo cerrado');
  }

  protected async reabrir(objetivo: Objetivo): Promise<void> {
    if (this.reabriendo()) return;
    this.reabriendo.set(true);
    this.errorReabrir.set(null);
    const error = await this.datos.reabrir([objetivo.id]);
    this.reabriendo.set(false);
    if (error) {
      this.errorReabrir.set(error);
      return;
    }
    this.reemplazar({ ...objetivo, cierre: null });
    this.avisos.mostrar('Objetivo reabierto');
  }

  protected reemplazar(objetivo: Objetivo): void {
    this.vista.update((lista) => lista?.map((o) => (o.id === objetivo.id ? objetivo : o)));
  }

  /** Trae el año completo: cuántos vidrios tiene el tramo depende de los vecinos. */
  private async traer(id: string): Promise<Objetivo[]> {
    const objetivo = await this.datos.traer(id);
    return objetivo ? this.datos.traerAnio(objetivo.anio) : [];
  }
}
