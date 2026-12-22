import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReporteMensualInsertDTO } from '../models/ReporteMensualInsertDTO';
import { ReporteMensualListDTO } from '../models/ReporteMensualListDTO';

@Injectable({
  providedIn: 'root',
})
export class Reportemensualservice {
  private apiURL = `${environment.base}/api/reportes-mensuales`;

  constructor(private http: HttpClient) {}

  list(): Observable<ReporteMensualListDTO[]> {
    return this.http.get<ReporteMensualListDTO[]>(this.apiURL);
  }

  insert(obj: ReporteMensualInsertDTO): Observable<ReporteMensualListDTO> {
    return this.http.post<ReporteMensualListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ReporteMensualListDTO> {
    return this.http.get<ReporteMensualListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ReporteMensualInsertDTO): Observable<ReporteMensualListDTO> {
    return this.http.put<ReporteMensualListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Versiones del reporte de un mes ("AAAA-MM")
  listarPorMes(mes: string): Observable<ReporteMensualListDTO[]> {
    return this.http.get<ReporteMensualListDTO[]>(`${this.apiURL}/mes/${mes}`);
  }
}
