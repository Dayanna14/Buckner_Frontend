import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { HistorialEntregaDTO } from '../models/HistorialEntregaDTO';

// /api/historial-entregas (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Historialentregaservice {
  private apiURL = `${environment.base}/api/historial-entregas`;

  constructor(private http: HttpClient) {}

  list(): Observable<HistorialEntregaDTO[]> {
    return this.http.get<HistorialEntregaDTO[]>(this.apiURL);
  }

  insert(obj: HistorialEntregaDTO): Observable<HistorialEntregaDTO> {
    return this.http.post<HistorialEntregaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<HistorialEntregaDTO> {
    return this.http.get<HistorialEntregaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: HistorialEntregaDTO): Observable<HistorialEntregaDTO> {
    return this.http.put<HistorialEntregaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorEntrega(idEntrega: number): Observable<HistorialEntregaDTO[]> {
    return this.http.get<HistorialEntregaDTO[]>(`${this.apiURL}/entrega/${idEntrega}`);
  }
}
