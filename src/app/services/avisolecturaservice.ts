import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AvisoLecturaInsertDTO } from '../models/AvisoLecturaInsertDTO';
import { AvisoLecturaListDTO } from '../models/AvisoLecturaListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Avisolecturaservice {
  private apiURL = `${environment.base}/api/avisos-lectura`;

  constructor(private http: HttpClient) {}

  list(): Observable<AvisoLecturaListDTO[]> {
    return this.http.get<AvisoLecturaListDTO[]>(this.apiURL);
  }

  insert(obj: AvisoLecturaInsertDTO): Observable<AvisoLecturaListDTO> {
    return this.http.post<AvisoLecturaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AvisoLecturaListDTO> {
    return unoDe(this.list(), 'idLectura', id);
  }

  update(obj: AvisoLecturaInsertDTO): Observable<AvisoLecturaListDTO> {
    return this.http.put<AvisoLecturaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Cuántas chicas ya leyeron un aviso
  contarLecturas(idAviso: number): Observable<number> {
    return this.http.get<AvisoLecturaListDTO[]>(`${this.apiURL}/aviso/${idAviso}`).pipe(map((l) => l.length));
  }

  // Lecturas de una chica
  listarPorUsuario(idUsuario: number): Observable<AvisoLecturaListDTO[]> {
    return this.http.get<AvisoLecturaListDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }

  // Quiénes leyeron un aviso
  listarPorAviso(idAviso: number): Observable<AvisoLecturaListDTO[]> {
    return this.http.get<AvisoLecturaListDTO[]>(`${this.apiURL}/aviso/${idAviso}`);
  }

  // Si una chica ya leyó un aviso
  yaLeyo(idAviso: number, idUsuario: number): Observable<boolean> {
    return this.http.get<AvisoLecturaListDTO[]>(`${this.apiURL}/usuario/${idUsuario}`).pipe(map((l) => l.some((x) => Number(campo(x, 'idAviso')) === idAviso)));
  }
}
