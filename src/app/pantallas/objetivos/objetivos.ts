import { Component, computed, inject, input, resource } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatosObjetivos } from '../../datos/objetivos';
import { estaCerrado, NOMBRE_CIERRE } from '../../dominio/cierre';
import { aniosParaCargar, hoyLocal } from '../../dominio/fechas';
import { describirMeta, describirPlazo, NOMBRE_CATEGORIA } from '../../dominio/objetivo';
import { CATEGORIAS } from '../../dominio/tipos';
import { MAX_OBJETIVOS_POR_CATEGORIA } from '../../dominio/vitral';
import { Boton } from '../../ui/boton/boton';
import { Segmentos } from '../../ui/segmentos/segmentos';

@Component({
  selector: 'app-objetivos',
  imports: [RouterLink, Boton, Segmentos],
  templateUrl: './objetivos.html',
  styleUrl: './objetivos.css',
})
export class Objetivos {
  /** Viene de la dirección (`?anio=2027`): así volver atrás conserva el año. */
  readonly anio = input<string>();

  private readonly datos = inject(DatosObjetivos);
  private readonly router = inject(Router);
  protected readonly hoy = hoyLocal();
  protected readonly anios = aniosParaCargar(this.hoy).map((a) => ({
    valor: a,
    texto: String(a),
  }));
  protected readonly maximo = MAX_OBJETIVOS_POR_CATEGORIA;
  protected readonly meta = describirMeta;
  protected readonly plazo = describirPlazo;
  protected readonly nombreCierre = NOMBRE_CIERRE;

  protected readonly elegido = computed(
    () => this.anios.find((a) => a.texto === this.anio())?.valor ?? this.anios[0].valor,
  );
  protected readonly objetivos = resource({
    params: () => this.elegido(),
    loader: ({ params }) => this.datos.traerAnio(params),
  });
  protected readonly grupos = computed(() => {
    const todos = this.objetivos.hasValue() ? this.objetivos.value() : [];
    return CATEGORIAS.map((categoria) => ({
      categoria,
      nombre: NOMBRE_CATEGORIA[categoria],
      objetivos: todos.filter((o) => o.categoria === categoria),
    }));
  });
  protected readonly vacio = computed(() => this.grupos().every((g) => g.objetivos.length === 0));
  /** Sumar un objetivo reabriría el año sin querer. */
  protected readonly cerrado = computed(() =>
    estaCerrado(
      this.elegido(),
      this.grupos().flatMap((g) => g.objetivos),
      this.hoy,
    ),
  );
  protected readonly todoLleno = computed(() =>
    this.grupos().every((g) => g.objetivos.length >= MAX_OBJETIVOS_POR_CATEGORIA),
  );

  protected elegirAnio(anio: number | null): void {
    this.router.navigate(['/objetivos'], { queryParams: { anio }, replaceUrl: true });
  }
}
