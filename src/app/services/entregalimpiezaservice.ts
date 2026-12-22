import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EntregaLimpiezaInsertDTO } from '../models/EntregaLimpiezaInsertDTO';
import { EntregaLimpiezaListDTO } from '../models/EntregaLimpiezaListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Entregalimpiezaservice {
  private apiURL = `${environment.base}/api/entregas-limpieza`;

  constructor(private http: HttpClient) {}

  list(): Observable<EntregaLimpiezaListDTO[]> {
    return this.http.get<EntregaLimpiezaListDTO[]>(this.apiURL);
  }

  insert(obj: EntregaLimpiezaInsertDTO): Observable<EntregaLimpiezaListDTO> {
    return this.http.post<EntregaLimpiezaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<EntregaLimpiezaListDTO> {
    return this.http.get<EntregaLimpiezaListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: EntregaLimpiezaInsertDTO): Observable<EntregaLimpiezaListDTO> {
    return this.http.put<EntregaLimpiezaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Entregas que le toca revisar a la chica que recibe la zona
  porRevisar(idReceptora: number): Observable<EntregaLimpiezaListDTO[]> {
    return filtrar(this.list(), (e) => Number(campo(e, 'idRevisora')) === idReceptora && ['PENDIENTE', 'EN_REVISION'].includes(String(campo(e, 'estadoRevision'))));
  }

  // Todos los intentos de entrega de un turno
  historialDeTurno(idTurno: number): Observable<EntregaLimpiezaListDTO[]> {
    return filtrar(this.list(), (e) => Number(campo(e, 'idTurno')) === idTurno);
  }
}
