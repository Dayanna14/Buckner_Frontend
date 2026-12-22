import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { TurnoInsertDTO } from '../models/TurnoInsertDTO';
import { TurnoListDTO } from '../models/TurnoListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Turnoservice {
  private apiURL = `${environment.base}/api/turnos`;

  constructor(private http: HttpClient) {}

  list(): Observable<TurnoListDTO[]> {
    return this.http.get<TurnoListDTO[]>(this.apiURL);
  }

  insert(obj: TurnoInsertDTO): Observable<TurnoListDTO> {
    return this.http.post<TurnoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<TurnoListDTO> {
    return this.http.get<TurnoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: TurnoInsertDTO): Observable<TurnoListDTO> {
    return this.http.put<TurnoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Turnos de una chica
  misTurnos(idUsuario: number): Observable<TurnoListDTO[]> {
    return this.http.get<TurnoListDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }

  // Turnos de un día (fecha "AAAA-MM-DD")
  turnosDelDia(fecha: string): Observable<TurnoListDTO[]> {
    const params = new HttpParams().set('inicio', fecha).set('fin', fecha);
    return this.http.get<TurnoListDTO[]>(`${this.apiURL}/fechas`, { params });
  }

  // Turnos por tipo entre dos fechas
  buscarPorTipoYRango(tipo: string, inicio: string, fin: string): Observable<TurnoListDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return filtrar(this.http.get<TurnoListDTO[]>(`${this.apiURL}/fechas`, { params }), (t) => String(campo(t, 'tipoActividad')) === tipo);
  }
}
