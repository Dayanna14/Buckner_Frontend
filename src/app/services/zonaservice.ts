import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ZonaInsertDTO } from '../models/ZonaInsertDTO';
import { ZonaListDTO } from '../models/ZonaListDTO';

@Injectable({
  providedIn: 'root',
})
export class Zonaservice {
  private apiURL = `${environment.base}/api/zonas`;

  constructor(private http: HttpClient) {}

  list(): Observable<ZonaListDTO[]> {
    return this.http.get<ZonaListDTO[]>(this.apiURL);
  }

  insert(obj: ZonaInsertDTO): Observable<ZonaListDTO> {
    return this.http.post<ZonaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ZonaListDTO> {
    return this.http.get<ZonaListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ZonaInsertDTO): Observable<ZonaListDTO> {
    return this.http.put<ZonaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Zonas activas en orden
  listarActivas(): Observable<ZonaListDTO[]> {
    return this.http.get<ZonaListDTO[]>(`${this.apiURL}/activas`);
  }
}
