import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlatoDTO } from '../models/PlatoDTO';

// /api/platos (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Platosservice {
  private apiURL = `${environment.base}/api/platos`;

  constructor(private http: HttpClient) {}

  list(): Observable<PlatoDTO[]> {
    return this.http.get<PlatoDTO[]>(this.apiURL);
  }

  insert(obj: PlatoDTO): Observable<PlatoDTO> {
    return this.http.post<PlatoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<PlatoDTO> {
    return this.http.get<PlatoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PlatoDTO): Observable<PlatoDTO> {
    return this.http.put<PlatoDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }
}
