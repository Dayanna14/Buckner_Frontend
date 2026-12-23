import { Observable, map, of, switchMap, throwError } from 'rxjs';

// Consultas que el backend no tiene: se arman en el front con lo que ya trae la lista.
// (El backend no se modifica.)

// Lee un campo sin importar el tipo del modelo
export function campo(x: unknown, k: string): unknown {
  return (x as Record<string, unknown> | null)?.[k];
}

// Busca un registro por id dentro de la lista. Si no está, responde como un 404 del backend.
export function unoDe<T>(lista$: Observable<T[]>, k: string, id: number): Observable<T> {
  return lista$.pipe(
    switchMap((l) => {
      const x = l.find((e) => Number(campo(e, k)) === Number(id));
      return x ? of(x) : throwError(() => ({ status: 404, error: { message: 'No se encontró el registro.' } }));
    }),
  );
}

// Filtra la lista con una condición
export function filtrar<T>(lista$: Observable<T[]>, cumple: (x: T) => boolean): Observable<T[]> {
  return lista$.pipe(map((l) => l.filter(cumple)));
}
