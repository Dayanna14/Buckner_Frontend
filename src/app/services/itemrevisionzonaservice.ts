import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ItemRevisionZonaInsertDTO } from '../models/ItemRevisionZonaInsertDTO';
import { ItemRevisionZonaListDTO } from '../models/ItemRevisionZonaListDTO';

@Injectable({
  providedIn: 'root',
})
export class Itemrevisionzonaservice {
  private apiURL = `${environment.base}/api/items-revision`;

  constructor(private http: HttpClient) {}

  list(): Observable<ItemRevisionZonaListDTO[]> {
    return this.http.get<ItemRevisionZonaListDTO[]>(this.apiURL);
  }

  insert(obj: ItemRevisionZonaInsertDTO): Observable<ItemRevisionZonaListDTO> {
    return this.http.post<ItemRevisionZonaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ItemRevisionZonaListDTO> {
    return this.http.get<ItemRevisionZonaListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ItemRevisionZonaInsertDTO): Observable<ItemRevisionZonaListDTO> {
    return this.http.put<ItemRevisionZonaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Checklist de revisión de una zona
  listarPorZona(idZona: number): Observable<ItemRevisionZonaListDTO[]> {
    return this.http.get<ItemRevisionZonaListDTO[]>(`${this.apiURL}/zona/${idZona}`);
  }
}
