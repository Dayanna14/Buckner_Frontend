import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { TurnoDTO } from '../models/TurnoDTO';
import { ContarDTO } from '../models/ContarDTO';

// /api/turnos (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Turnosservice {
  private apiURL = `${environment.base}/api/turnos`;

  constructor(private http: HttpClient) {}

  list(): Observable<TurnoDTO[]> {
    return this.http.get<TurnoDTO[]>(this.apiURL);
  }

  insert(obj: TurnoDTO): Observable<TurnoDTO> {
    return this.http.post<TurnoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<TurnoDTO> {
    return this.http.get<TurnoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: TurnoDTO): Observable<TurnoDTO> {
    return this.http.put<TurnoDTO>(this.apiURL, obj);
  }

  // La propia usuaria marca su turno: cocina (con foto), basura o compras
  cumplir(id: number, urlEvidencia: string | null, comentario: string | null = null, otraComida = false): Observable<TurnoDTO> {
    return this.http.put<TurnoDTO>(`${this.apiURL}/${id}/cumplir`, { urlEvidencia, comentario, otraComida });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorUsuario(idUsuario: number): Observable<TurnoDTO[]> {
    return this.http.get<TurnoDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }

  // inicio y fin en formato AAAA-MM-DD
  listarPorFechas(inicio: string, fin: string): Observable<TurnoDTO[]> {
    return this.http.get<TurnoDTO[]>(`${this.apiURL}/fechas`, { params: { inicio, fin } });
  }

  contarPorUsuaria(): Observable<ContarDTO[]> {
    return this.http.get<ContarDTO[]>(`${this.apiURL}/queries`);
  }
}
