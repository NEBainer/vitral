import { Component, computed, inject, input, resource, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { enVitral, resumenAvance } from '../../dominio/anotar';
import {
  cierreEmpezado,
  enOrden,
  estaCerrado,
  NOMBRE_CIERRE,
  puedeCerrarse,
  respaldo,
  resumenAnio,
} from '../../dominio/cierre';
import { hoyLocal, yaPaso } from '../../dominio/fechas';
import { Avisos } from '../../ui/aviso/aviso';
import { Boton } from '../../ui/boton/boton';
import { Confirmar } from '../../ui/confirmar/confirmar';
import { descargar } from '../../ui/descargar';
import { Vitral } from '../../ui/vitral/vitral';

/** Un año: su vitral, cómo terminó cada objetivo y lo que dejó. */
@Component({
  selector: 'app-anio',
  imports: [RouterLink, Boton, Confirmar, Vitral],
  templateUrl: './anio.html',
  styleUrl: './anio.css',
})
export class Anio {
  readonly anio = input.required<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly avisos = inject(Avisos);
  private readonly hoy = hoyLocal();
  protected readonly dialogo = viewChild(Confirmar);
  private readonly numero = computed(() => Number(this.anio()));

  protected readonly vista = resource({
    params: () => this.numero(),
    loader: async ({ params }) =>
      Number.isInteger(params) ? enOrden(await this.datos.traerAnio(params)) : [],
  });
  protected readonly objetivos = computed(() => (this.vista.hasValue() ? this.vista.value() : []));
  protected readonly vitral = computed(() => enVitral(this.objetivos()));
  protected readonly resumen = computed(() =>
    resumenAnio(this.numero(), this.objetivos(), this.hoy),
  );
  protected readonly cerrado = computed(() =>
    estaCerrado(this.numero(), this.objetivos(), this.hoy),
  );
  protected readonly cerrable = computed(
    () => puedeCerrarse(this.numero(), this.hoy) && !this.cerrado(),
  );
  /** Los años en curso se completan desde "Objetivos". */
  protected readonly ampliable = computed(() => yaPaso(this.numero(), this.hoy) && !this.cerrado());
  protected readonly empezado = computed(() => cierreEmpezado(this.objetivos()));
  protected readonly filas = computed(() =>
    this.objetivos().map((o) => ({
      id: o.id,
      categoria: o.categoria,
      titulo: o.titulo,
      detalle: [o.cierre && NOMBRE_CIERRE[o.cierre], resumenAvance(o)].filter(Boolean).join(' · '),
      aprendizaje: o.aprendizaje,
    })),
  );

  protected readonly reabriendo = signal(false);
  protected readonly errorReabrir = signal<string | null>(null);

  protected exportar(): void {
    const nombre = `vitral-${this.anio()}.json`;
    descargar(nombre, respaldo(this.numero(), this.objetivos(), this.hoy));
    this.avisos.mostrar(`Descargando ${nombre}`);
  }

  protected confirmarReapertura(): void {
    this.errorReabrir.set(null);
    this.dialogo()?.abrir();
  }

  /** Lo descartado sigue así, salvo que no haya otra cosa para reabrir. */
  protected async reabrir(): Promise<void> {
    if (this.reabriendo()) return;
    this.reabriendo.set(true);
    this.errorReabrir.set(null);
    const otros = this.objetivos().filter((o) => o.cierre !== 'ya_no_era_para_mi');
    const ids = (otros.length > 0 ? otros : this.objetivos()).map((o) => o.id);
    const error = await this.datos.reabrir(ids);
    this.reabriendo.set(false);
    if (error) {
      this.errorReabrir.set(error);
      return;
    }
    this.dialogo()?.cerrar();
    this.vista.update((lista) =>
      lista?.map((o) => (ids.includes(o.id) ? { ...o, cierre: null } : o)),
    );
    this.avisos.mostrar(`Reabriste ${this.anio()}`);
  }
}
