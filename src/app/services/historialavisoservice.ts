import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { HistorialAvisoDTO } from '../models/HistorialAvisoDTO';

// El historial lo escribe el backend al editar o retirar un aviso: aquí solo se consulta
@Injectable({
  providedIn: 'root',
})
export class Historialavisoservice {
  private apiURL = `${environment.base}/api/historial-avisos`;

  constructor(private http: HttpClient) {}

  list(): Observable<HistorialAvisoDTO[]> {
    return this.http.get<HistorialAvisoDTO[]>(this.apiURL);
  }

  listId(id: number): Observable<HistorialAvisoDTO> {
    return this.http.get<HistorialAvisoDTO>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  listarPorAviso(idAviso: number): Observable<HistorialAvisoDTO[]> {
    return this.http.get<HistorialAvisoDTO[]>(`${this.apiURL}/aviso/${idAviso}`);
  }
}
