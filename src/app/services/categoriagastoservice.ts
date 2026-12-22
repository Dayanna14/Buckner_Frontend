import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CategoriaGastoInsertDTO } from '../models/CategoriaGastoInsertDTO';
import { CategoriaGastoListDTO } from '../models/CategoriaGastoListDTO';

@Injectable({
  providedIn: 'root',
})
export class Categoriagastoservice {
  private apiURL = `${environment.base}/api/categorias-gasto`;

  constructor(private http: HttpClient) {}

  list(): Observable<CategoriaGastoListDTO[]> {
    return this.http.get<CategoriaGastoListDTO[]>(this.apiURL);
  }

  insert(obj: CategoriaGastoInsertDTO): Observable<CategoriaGastoListDTO> {
    return this.http.post<CategoriaGastoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<CategoriaGastoListDTO> {
    return this.http.get<CategoriaGastoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: CategoriaGastoInsertDTO): Observable<CategoriaGastoListDTO> {
    return this.http.put<CategoriaGastoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Categorías que se pueden elegir
  listarActivas(): Observable<CategoriaGastoListDTO[]> {
    return this.http.get<CategoriaGastoListDTO[]>(`${this.apiURL}/activas`);
  }
}
