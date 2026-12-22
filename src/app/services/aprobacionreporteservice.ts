import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AprobacionReporteDTO } from '../models/AprobacionReporteDTO';

@Injectable({
  providedIn: 'root',
})
export class Aprobacionreporteservice {
  private apiURL = `${environment.base}/api/aprobaciones-reporte`;

  constructor(private http: HttpClient) {}

  list(): Observable<AprobacionReporteDTO[]> {
    return this.http.get<AprobacionReporteDTO[]>(this.apiURL);
  }

  insert(obj: AprobacionReporteDTO): Observable<AprobacionReporteDTO> {
    return this.http.post<AprobacionReporteDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AprobacionReporteDTO> {
    return this.http.get<AprobacionReporteDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: AprobacionReporteDTO): Observable<AprobacionReporteDTO> {
    return this.http.put<AprobacionReporteDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  listarPorReporte(idReporte: number): Observable<AprobacionReporteDTO[]> {
    return this.http.get<AprobacionReporteDTO[]>(`${this.apiURL}/reporte/${idReporte}`);
  }
}
