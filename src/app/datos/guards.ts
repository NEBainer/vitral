import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sesion } from './sesion';

// Los guards ordenan la navegación. Lo que protege los datos es RLS, en la base.

export const conSesion: CanActivateFn = async () => {
  // inject() va antes del await: después ya no hay contexto de inyección.
  const [sesion, router] = [inject(Sesion), inject(Router)];
  await sesion.lista;
  return sesion.activa() || router.createUrlTree(['/ingresar']);
};

export const sinSesion: CanActivateFn = async () => {
  const [sesion, router] = [inject(Sesion), inject(Router)];
  await sesion.lista;
  return !sesion.activa() || router.createUrlTree(['/']);
};
