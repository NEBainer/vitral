import { Routes } from '@angular/router';
import { Marco } from './ui/marco/marco';

export const routes: Routes = [
  {
    // Las pantallas sin barra (ingresar, alta, detalle) van fuera de este grupo.
    path: '',
    component: Marco,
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
    ],
  },
  { path: '**', redirectTo: '' },
];
