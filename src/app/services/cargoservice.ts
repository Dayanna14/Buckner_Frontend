import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CargoInstitucionalDTO } from '../models/CargoInstitucionalDTO';

@Injectable({
  providedIn: 'root',
})
export class Cargoservice {
  private apiURL = `${environment.base}/api/cargos-institucionales`;

  constructor(private http: HttpClient) {}

  list(): Observable<CargoInstitucionalDTO[]> {
    return this.http.get<CargoInstitucionalDTO[]>(this.apiURL);
  }

  insert(obj: CargoInstitucionalDTO): Observable<CargoInstitucionalDTO> {
    return this.http.post<CargoInstitucionalDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<CargoInstitucionalDTO> {
    return this.http.get<CargoInstitucionalDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: CargoInstitucionalDTO): Observable<CargoInstitucionalDTO> {
    return this.http.put<CargoInstitucionalDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Cargos de una usuaria
  listarPorUsuario(idUsuario: number): Observable<CargoInstitucionalDTO[]> {
    return this.http.get<CargoInstitucionalDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }
}
