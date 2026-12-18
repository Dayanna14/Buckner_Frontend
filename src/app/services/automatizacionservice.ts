import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// /api/automatizaciones: ejecuta a mano las tareas automáticas (solo ADMIN). No duplica lo que ya existe.
@Injectable({
  providedIn: 'root',
})
export class Automatizacionservice {
  private apiURL = `${environment.base}/api/automatizaciones`;

  constructor(private http: HttpClient) {}

  // mes: "2027-01"
  rotacionLimpieza(mes: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.apiURL}/rotacion-limpieza`, null, { params: { mes } });
  }

  // tipo: BASURA o COMPRAS · semana: el lunes, "2026-12-21"
  rotacionSemanal(tipo: string, semana: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.apiURL}/rotacion-semanal`, null, { params: { tipo, semana } });
  }

  diarias(): Observable<string[]> {
    return this.http.post<string[]>(`${this.apiURL}/diarias`, null);
  }
}
