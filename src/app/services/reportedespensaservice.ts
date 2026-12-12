import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReporteDespensaInsertDTO } from '../models/ReporteDespensaInsertDTO';
import { ReporteDespensaListDTO } from '../models/ReporteDespensaListDTO';

@Injectable({
  providedIn: 'root',
})
export class Reportedespensaservice {
  private apiURL = `${environment.base}/api/reportes-despensa`;

  constructor(private http: HttpClient) {}

  list(): Observable<ReporteDespensaListDTO[]> {
    return this.http.get<ReporteDespensaListDTO[]>(this.apiURL);
  }

  insert(obj: ReporteDespensaInsertDTO): Observable<ReporteDespensaListDTO> {
    return this.http.post<ReporteDespensaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ReporteDespensaListDTO> {
    return this.http.get<ReporteDespensaListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ReporteDespensaInsertDTO): Observable<ReporteDespensaListDTO> {
    return this.http.put<ReporteDespensaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }
}
