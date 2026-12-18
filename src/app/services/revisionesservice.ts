import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RevisionItemDTO } from '../models/RevisionItemDTO';

// /api/revisiones-item (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Revisionesservice {
  private apiURL = `${environment.base}/api/revisiones-item`;

  constructor(private http: HttpClient) {}

  list(): Observable<RevisionItemDTO[]> {
    return this.http.get<RevisionItemDTO[]>(this.apiURL);
  }

  insert(obj: RevisionItemDTO): Observable<RevisionItemDTO> {
    return this.http.post<RevisionItemDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<RevisionItemDTO> {
    return this.http.get<RevisionItemDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: RevisionItemDTO): Observable<RevisionItemDTO> {
    return this.http.put<RevisionItemDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorEntrega(idEntrega: number): Observable<RevisionItemDTO[]> {
    return this.http.get<RevisionItemDTO[]>(`${this.apiURL}/entrega/${idEntrega}`);
  }
}
