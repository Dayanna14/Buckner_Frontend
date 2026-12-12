import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AvisoInsertDTO } from '../models/AvisoInsertDTO';
import { AvisoListDTO } from '../models/AvisoListDTO';

@Injectable({
  providedIn: 'root',
})
export class Avisoservice {
  private apiURL = `${environment.base}/api/avisos`;

  constructor(private http: HttpClient) {}

  list(): Observable<AvisoListDTO[]> {
    return this.http.get<AvisoListDTO[]>(this.apiURL);
  }

  insert(obj: AvisoInsertDTO): Observable<AvisoListDTO> {
    return this.http.post<AvisoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AvisoListDTO> {
    return this.http.get<AvisoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: AvisoInsertDTO): Observable<AvisoListDTO> {
    return this.http.put<AvisoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Avisos más recientes primero
  listarRecientes(): Observable<AvisoListDTO[]> {
    return this.http.get<AvisoListDTO[]>(`${this.apiURL}/recientes`);
  }

  // Avisos que una chica aún no ha leído
  noLeidos(idUsuario: number): Observable<AvisoListDTO[]> {
    return this.http.get<AvisoListDTO[]>(`${this.apiURL}/no-leidos/${idUsuario}`);
  }
}
