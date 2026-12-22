import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlatoMenuInsertDTO } from '../models/PlatoMenuInsertDTO';
import { PlatoMenuListDTO } from '../models/PlatoMenuListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Platomenuservice {
  private apiURL = `${environment.base}/api/platos-menu`;

  constructor(private http: HttpClient) {}

  list(): Observable<PlatoMenuListDTO[]> {
    return this.http.get<PlatoMenuListDTO[]>(this.apiURL);
  }

  insert(obj: PlatoMenuInsertDTO): Observable<PlatoMenuListDTO> {
    return this.http.post<PlatoMenuListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<PlatoMenuListDTO> {
    return this.http.get<PlatoMenuListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PlatoMenuInsertDTO): Observable<PlatoMenuListDTO> {
    return this.http.put<PlatoMenuListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Platos de un menú mensual
  listarPorMenu(idMenu: number): Observable<PlatoMenuListDTO[]> {
    return this.http.get<PlatoMenuListDTO[]>(`${this.apiURL}/menu/${idMenu}`);
  }

  // Qué se cocina un día (fecha "AAAA-MM-DD")
  listarPorFecha(fecha: string): Observable<PlatoMenuListDTO[]> {
    const params = new HttpParams().set('inicio', fecha).set('fin', fecha);
    return this.http.get<PlatoMenuListDTO[]>(`${this.apiURL}/fechas`, { params });
  }
}
