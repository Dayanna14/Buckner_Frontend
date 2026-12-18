import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Loginservice } from '../../services/loginservice';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Loginservice);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }
  // Con contraseña temporal solo puede entrar a cambiarla
  if (auth.debeCambiarPassword() && !state.url.startsWith('/mi-contrasena')) {
    return router.createUrlTree(['/mi-contrasena']);
  }
  return true;
};
