import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReporteDespensaDTO } from '../models/ReporteDespensaDTO';

// /api/reportes-despensa (bloque 4: despensa)
import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Reportesdespensaservice {
  private apiURL = `${environment.base}/api/reportes-despensa`;

  constructor(private http: HttpClient) {}

  list(): Observable<ReporteDespensaDTO[]> {
    return this.http.get<ReporteDespensaDTO[]>(this.apiURL);
  }

  insert(obj: ReporteDespensaDTO): Observable<ReporteDespensaDTO> {
    return this.http.post<ReporteDespensaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ReporteDespensaDTO> {
    return unoDe(this.list(), 'idReporte', id);
  }

  update(obj: ReporteDespensaDTO): Observable<ReporteDespensaDTO> {
    return this.http.put<ReporteDespensaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }
}
