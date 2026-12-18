import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CompatibilidadZonaDTO } from '../models/CompatibilidadZonaDTO';

// /api/compatibilidades-zona (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Compatibilidadservice {
  private apiURL = `${environment.base}/api/compatibilidades-zona`;

  constructor(private http: HttpClient) {}

  list(): Observable<CompatibilidadZonaDTO[]> {
    return this.http.get<CompatibilidadZonaDTO[]>(this.apiURL);
  }

  insert(obj: CompatibilidadZonaDTO): Observable<CompatibilidadZonaDTO> {
    return this.http.post<CompatibilidadZonaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<CompatibilidadZonaDTO> {
    return this.http.get<CompatibilidadZonaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: CompatibilidadZonaDTO): Observable<CompatibilidadZonaDTO> {
    return this.http.put<CompatibilidadZonaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorZona(idZona: number): Observable<CompatibilidadZonaDTO[]> {
    return this.http.get<CompatibilidadZonaDTO[]>(`${this.apiURL}/zona/${idZona}`);
  }
}
