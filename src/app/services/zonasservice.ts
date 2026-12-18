import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ZonaDTO } from '../models/ZonaDTO';

// /api/zonas (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Zonasservice {
  private apiURL = `${environment.base}/api/zonas`;

  constructor(private http: HttpClient) {}

  list(): Observable<ZonaDTO[]> {
    return this.http.get<ZonaDTO[]>(this.apiURL);
  }

  insert(obj: ZonaDTO): Observable<ZonaDTO> {
    return this.http.post<ZonaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ZonaDTO> {
    return this.http.get<ZonaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ZonaDTO): Observable<ZonaDTO> {
    return this.http.put<ZonaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarActivas(): Observable<ZonaDTO[]> {
    return this.http.get<ZonaDTO[]>(`${this.apiURL}/activas`);
  }
}
