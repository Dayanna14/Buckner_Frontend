import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

export interface Feriado {
  fecha: string;  // AAAA-MM-DD
  nombre: string; // en español, como sale en Perú
}

// Nager.Date: API pública con los feriados de cada país. Gratis y sin clave.
// Se pide una vez por año y se guarda en memoria.
@Injectable({
  providedIn: 'root',
})
export class Feriadoservice {
  private apiURL = 'https://date.nager.at/api/v3/PublicHolidays';
  private cache = new Map<number, Observable<Feriado[]>>();

  constructor(private http: HttpClient) {}

  delAnio(anio: number): Observable<Feriado[]> {
    if (!this.cache.has(anio)) {
      this.cache.set(anio, this.http.get<{ date: string; localName: string }[]>(`${this.apiURL}/${anio}/PE`).pipe(
        map((r) => r.map((f) => ({ fecha: f.date, nombre: f.localName }))),
        catchError(() => of([])), // si no hay internet, la app sigue sin feriados
        shareReplay(1),
      ));
    }
    return this.cache.get(anio)!;
  }

  // Feriados de un mes (mes de 1 a 12)
  delMes(anio: number, mes: number): Observable<Feriado[]> {
    const pre = `${anio}-${String(mes).padStart(2, '0')}`;
    return this.delAnio(anio).pipe(map((l) => l.filter((f) => f.fecha.startsWith(pre))));
  }
}
