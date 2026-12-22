import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PropuestaDelegacionListDTO } from '../models/PropuestaDelegacionListDTO';
import { PropuestaDelegacionInsertDTO } from '../models/PropuestaDelegacionInsertDTO';
import { ElegibleDelegadaDTO } from '../models/ElegibleDelegadaDTO';

@Injectable({
  providedIn: 'root',
})
export class Propuestadelegacionservice {
  private apiURL = `${environment.base}/api/propuestas-delegacion`;

  constructor(private http: HttpClient) {}

  list(): Observable<PropuestaDelegacionListDTO[]> {
    return this.http.get<PropuestaDelegacionListDTO[]>(this.apiURL);
  }

  listId(id: number): Observable<PropuestaDelegacionListDTO> {
    return this.http.get<PropuestaDelegacionListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PropuestaDelegacionInsertDTO): Observable<PropuestaDelegacionListDTO> {
    return this.http.put<PropuestaDelegacionListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  listarElegibles(): Observable<ElegibleDelegadaDTO[]> {
    return this.http.get<ElegibleDelegadaDTO[]>(`${this.apiURL}/elegibles`);
  }

  sortear(observacion: string | null): Observable<PropuestaDelegacionListDTO> {
    const params: Record<string, string> = observacion ? { observacion } : {};
    return this.http.post<PropuestaDelegacionListDTO>(`${this.apiURL}/sorteo`, null, { params });
  }
}
