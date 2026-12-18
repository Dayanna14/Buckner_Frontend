import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ExcepcionTurnoDTO } from '../models/ExcepcionTurnoDTO';

// /api/excepciones-turno (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Excepcionservice {
  private apiURL = `${environment.base}/api/excepciones-turno`;

  constructor(private http: HttpClient) {}

  list(): Observable<ExcepcionTurnoDTO[]> {
    return this.http.get<ExcepcionTurnoDTO[]>(this.apiURL);
  }

  insert(obj: ExcepcionTurnoDTO): Observable<ExcepcionTurnoDTO> {
    return this.http.post<ExcepcionTurnoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ExcepcionTurnoDTO> {
    return this.http.get<ExcepcionTurnoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ExcepcionTurnoDTO): Observable<ExcepcionTurnoDTO> {
    return this.http.put<ExcepcionTurnoDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorTurno(idTurno: number): Observable<ExcepcionTurnoDTO[]> {
    return this.http.get<ExcepcionTurnoDTO[]>(`${this.apiURL}/turno/${idTurno}`);
  }

  listarPorEstado(estado: string): Observable<ExcepcionTurnoDTO[]> {
    return this.http.get<ExcepcionTurnoDTO[]>(`${this.apiURL}/estado/${estado}`);
  }
}
