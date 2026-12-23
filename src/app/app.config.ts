import { ApplicationConfig, LOCALE_ID, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { cargaInterceptor } from './core/interceptors/carga-interceptor';
import { cacheInterceptor } from './core/interceptors/cache-interceptor';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { PaginadorEs } from './services/paginadorservice';

// Fechas y números en español de Perú ("viernes 11 de diciembre", S/)
registerLocaleData(localeEsPe);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Animaciones que usa ngx-charts (gráficos del Resumen)
    provideAnimationsAsync(),
    provideHttpClient(withFetch(), withInterceptors([cacheInterceptor, cargaInterceptor, authInterceptor])),
    // Fechas en formato DD/MM/AAAA (Perú) en todos los datepicker
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'es-PE' },
    { provide: LOCALE_ID, useValue: 'es-PE' },
    { provide: MatPaginatorIntl, useClass: PaginadorEs },
    // App instalable: guarda la app en el celular y la actualiza sola al publicar (solo en producción)
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' }),
  ],
};
