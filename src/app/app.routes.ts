import { Routes } from '@angular/router';
import { conSesion, sinSesion } from './datos/guards';
import { Marco } from './ui/marco/marco';

const formularioObjetivo = () =>
  import('./pantallas/formulario-objetivo/formulario-objetivo').then((m) => m.FormularioObjetivo);

export const routes: Routes = [
  {
    path: 'ingresar',
    title: 'Ingresar | Vitral',
    canActivate: [sinSesion],
    loadComponent: () => import('./pantallas/ingresar/ingresar').then((m) => m.Ingresar),
  },
  {
    path: 'objetivos/nuevo',
    title: 'Nuevo objetivo | Vitral',
    canActivate: [conSesion],
    loadComponent: formularioObjetivo,
  },
  {
    path: 'objetivos/:id',
    title: 'Objetivo | Vitral',
    canActivate: [conSesion],
    loadComponent: () => import('./pantallas/detalle/detalle').then((m) => m.Detalle),
  },
  {
    path: 'objetivos/:id/editar',
    title: 'Editar objetivo | Vitral',
    canActivate: [conSesion],
    loadComponent: formularioObjetivo,
  },
  {
    path: 'cierre/:anio',
    title: 'Cierre de año | Vitral',
    canActivate: [conSesion],
    loadComponent: () => import('./pantallas/cierre/cierre').then((m) => m.CierreAnio),
  },
  {
    // Las pantallas sin barra (ingresar, alta, detalle, cierre) van fuera de este grupo.
    path: '',
    component: Marco,
    canActivate: [conSesion],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Este año | Vitral',
        loadComponent: () => import('./pantallas/este-anio/este-anio').then((m) => m.EsteAnio),
      },
      {
        path: 'objetivos',
        title: 'Objetivos | Vitral',
        loadComponent: () => import('./pantallas/objetivos/objetivos').then((m) => m.Objetivos),
      },
      {
        path: 'anios',
        title: 'Años | Vitral',
        loadComponent: () => import('./pantallas/anios/anios').then((m) => m.Anios),
      },
      {
        path: 'anios/:anio',
        title: 'Un año | Vitral',
        loadComponent: () => import('./pantallas/anio/anio').then((m) => m.Anio),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
