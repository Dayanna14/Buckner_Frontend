import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Loginservice } from '../../services/loginservice';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return next(req);
  }

  // Local: http://localhost:8087 · Desplegado: la URL de Render (sale del environment)
  if (!req.url.startsWith(environment.base) || req.url.endsWith('/login')) {
    return next(req);
  }

  const token = sessionStorage.getItem('token');
  if (!token) {
    return next(req);
  }

  const auth = inject(Loginservice);
  const router = inject(Router);

  return next(
    req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
  ).pipe(
    // Si el token venció (401), se cierra la sesión y se vuelve al login avisando el motivo
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { expirada: 1, returnUrl: router.url } });
      }
      return throwError(() => err);
    })
  );
};
