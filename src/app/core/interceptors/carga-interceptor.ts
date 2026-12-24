import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { Ui } from '../../services/uiservice';
import { environment } from '../../../environments/environment';

// Cuenta los pedidos al backend que siguen esperando, para mostrar la mascota de "cargando"
export const cargaInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.base)) {
    return next(req);
  }
  const ui = inject(Ui);
  ui.pendientes.update((n) => n + 1);
  return next(req).pipe(tap((e) => { if (e instanceof HttpResponse) ui.ultimaRespuesta = Date.now(); }), finalize(() => ui.pendientes.update((n) => Math.max(0, n - 1))));
};
