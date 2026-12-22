import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ItemListaCompraInsertDTO } from '../models/ItemListaCompraInsertDTO';
import { ItemListaCompraListDTO } from '../models/ItemListaCompraListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Itemlistacompraservice {
  private apiURL = `${environment.base}/api/items-lista`;

  constructor(private http: HttpClient) {}

  list(): Observable<ItemListaCompraListDTO[]> {
    return this.http.get<ItemListaCompraListDTO[]>(this.apiURL);
  }

  insert(obj: ItemListaCompraInsertDTO): Observable<ItemListaCompraListDTO> {
    return this.http.post<ItemListaCompraListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ItemListaCompraListDTO> {
    return unoDe(this.list(), 'idItem', id);
  }

  update(obj: ItemListaCompraInsertDTO): Observable<ItemListaCompraListDTO> {
    return this.http.put<ItemListaCompraListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Productos de una lista de compras
  listarPorLista(idLista: number): Observable<ItemListaCompraListDTO[]> {
    return this.http.get<ItemListaCompraListDTO[]>(`${this.apiURL}/lista/${idLista}`);
  }
}
