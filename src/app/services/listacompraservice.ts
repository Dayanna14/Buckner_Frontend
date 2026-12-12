import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ListaCompraInsertDTO } from '../models/ListaCompraInsertDTO';
import { ListaCompraListDTO } from '../models/ListaCompraListDTO';

@Injectable({
  providedIn: 'root',
})
export class Listacompraservice {
  private apiURL = `${environment.base}/api/listas-compra`;

  constructor(private http: HttpClient) {}

  list(): Observable<ListaCompraListDTO[]> {
    return this.http.get<ListaCompraListDTO[]>(this.apiURL);
  }

  insert(obj: ListaCompraInsertDTO): Observable<ListaCompraListDTO> {
    return this.http.post<ListaCompraListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ListaCompraListDTO> {
    return this.http.get<ListaCompraListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ListaCompraInsertDTO): Observable<ListaCompraListDTO> {
    return this.http.put<ListaCompraListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Listas por tipo (semanal, mensual...)
  listarPorTipo(tipo: string): Observable<ListaCompraListDTO[]> {
    return this.http.get<ListaCompraListDTO[]>(`${this.apiURL}/tipo/${tipo}`);
  }
}
