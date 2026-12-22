import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AtencionRestriccionDTO } from '../models/AtencionRestriccionDTO';

// /api/atenciones-restriccion (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Atencionesservice {
  private apiURL = `${environment.base}/api/atenciones-restriccion`;

  constructor(private http: HttpClient) {}

  list(): Observable<AtencionRestriccionDTO[]> {
    return this.http.get<AtencionRestriccionDTO[]>(this.apiURL);
  }

  insert(obj: AtencionRestriccionDTO): Observable<AtencionRestriccionDTO> {
    return this.http.post<AtencionRestriccionDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AtencionRestriccionDTO> {
    return this.http.get<AtencionRestriccionDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: AtencionRestriccionDTO): Observable<AtencionRestriccionDTO> {
    return this.http.put<AtencionRestriccionDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorPlatoMenu(idPlatoMenu: number): Observable<AtencionRestriccionDTO[]> {
    return this.http.get<AtencionRestriccionDTO[]>(`${this.apiURL}/plato-menu/${idPlatoMenu}`);
  }
}
