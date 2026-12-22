import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IngredienteDTO } from '../models/IngredienteDTO';

// /api/ingredientes-plato (bloque 5: cocina)
import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Ingredientesservice {
  private apiURL = `${environment.base}/api/ingredientes-plato`;

  constructor(private http: HttpClient) {}

  list(): Observable<IngredienteDTO[]> {
    return this.http.get<IngredienteDTO[]>(this.apiURL);
  }

  insert(obj: IngredienteDTO): Observable<IngredienteDTO> {
    return this.http.post<IngredienteDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<IngredienteDTO> {
    return unoDe(this.list(), 'idIngrediente', id);
  }

  update(obj: IngredienteDTO): Observable<IngredienteDTO> {
    return this.http.put<IngredienteDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorVersion(idVersion: number): Observable<IngredienteDTO[]> {
    return this.http.get<IngredienteDTO[]>(`${this.apiURL}/version/${idVersion}`);
  }
}
