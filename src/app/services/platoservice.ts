import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlatoInsertDTO } from '../models/PlatoInsertDTO';
import { PlatoListDTO } from '../models/PlatoListDTO';

@Injectable({
  providedIn: 'root',
})
export class Platoservice {
  private apiURL = `${environment.base}/api/platos`;

  constructor(private http: HttpClient) {}

  list(): Observable<PlatoListDTO[]> {
    return this.http.get<PlatoListDTO[]>(this.apiURL);
  }

  insert(obj: PlatoInsertDTO): Observable<PlatoListDTO> {
    return this.http.post<PlatoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<PlatoListDTO> {
    return this.http.get<PlatoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PlatoInsertDTO): Observable<PlatoListDTO> {
    return this.http.put<PlatoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Platos por tipo de proteína
  listarPorProteina(tipoProteina: string): Observable<PlatoListDTO[]> {
    return this.http.get<PlatoListDTO[]>(`${this.apiURL}/proteina/${tipoProteina}`);
  }
}
