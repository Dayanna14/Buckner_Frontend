import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RevisionItemInsertDTO } from '../models/RevisionItemInsertDTO';
import { RevisionItemListDTO } from '../models/RevisionItemListDTO';

@Injectable({
  providedIn: 'root',
})
export class Revisionitemservice {
  private apiURL = `${environment.base}/api/revisiones`;

  constructor(private http: HttpClient) {}

  list(): Observable<RevisionItemListDTO[]> {
    return this.http.get<RevisionItemListDTO[]>(this.apiURL);
  }

  insert(obj: RevisionItemInsertDTO): Observable<RevisionItemListDTO> {
    return this.http.post<RevisionItemListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<RevisionItemListDTO> {
    return this.http.get<RevisionItemListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: RevisionItemInsertDTO): Observable<RevisionItemListDTO> {
    return this.http.put<RevisionItemListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Checklist marcado de una entrega
  listarPorEntrega(idEntrega: number): Observable<RevisionItemListDTO[]> {
    return this.http.get<RevisionItemListDTO[]>(`${this.apiURL}/entrega/${idEntrega}`);
  }
}
