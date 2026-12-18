import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ItemRevisionDTO } from '../models/ItemRevisionDTO';

// /api/items-revision-zona (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Itemsrevisionservice {
  private apiURL = `${environment.base}/api/items-revision-zona`;

  constructor(private http: HttpClient) {}

  list(): Observable<ItemRevisionDTO[]> {
    return this.http.get<ItemRevisionDTO[]>(this.apiURL);
  }

  insert(obj: ItemRevisionDTO): Observable<ItemRevisionDTO> {
    return this.http.post<ItemRevisionDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ItemRevisionDTO> {
    return this.http.get<ItemRevisionDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ItemRevisionDTO): Observable<ItemRevisionDTO> {
    return this.http.put<ItemRevisionDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorZona(idZona: number): Observable<ItemRevisionDTO[]> {
    return this.http.get<ItemRevisionDTO[]>(`${this.apiURL}/zona/${idZona}`);
  }
}
