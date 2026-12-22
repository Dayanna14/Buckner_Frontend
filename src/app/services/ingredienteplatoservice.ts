import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IngredientePlatoInsertDTO } from '../models/IngredientePlatoInsertDTO';
import { IngredientePlatoListDTO } from '../models/IngredientePlatoListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Ingredienteplatoservice {
  private apiURL = `${environment.base}/api/ingredientes-plato`;

  constructor(private http: HttpClient) {}

  list(): Observable<IngredientePlatoListDTO[]> {
    return this.http.get<IngredientePlatoListDTO[]>(this.apiURL);
  }

  insert(obj: IngredientePlatoInsertDTO): Observable<IngredientePlatoListDTO> {
    return this.http.post<IngredientePlatoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<IngredientePlatoListDTO> {
    return unoDe(this.list(), 'idIngrediente', id);
  }

  update(obj: IngredientePlatoInsertDTO): Observable<IngredientePlatoListDTO> {
    return this.http.put<IngredientePlatoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Ingredientes de un plato
  recetaDePlato(idPlato: number): Observable<IngredientePlatoListDTO[]> {
    return this.http.get<IngredientePlatoListDTO[]>(`${this.apiURL}/plato/${idPlato}`);
  }
}
