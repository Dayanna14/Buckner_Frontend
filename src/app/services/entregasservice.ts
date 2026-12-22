import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IntervencionEntregaDTO } from '../models/IntervencionEntregaDTO';
import { EntregaDTO } from '../models/EntregaDTO';
import { ContarDTO } from '../models/ContarDTO';

// /api/entregas-limpieza (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Entregasservice {
  private apiURL = `${environment.base}/api/entregas-limpieza`;

  constructor(private http: HttpClient) {}

  list(): Observable<EntregaDTO[]> {
    return this.http.get<EntregaDTO[]>(this.apiURL);
  }

  insert(obj: EntregaDTO): Observable<EntregaDTO> {
    return this.http.post<EntregaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<EntregaDTO> {
    return this.http.get<EntregaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: EntregaDTO): Observable<EntregaDTO> {
    return this.http.put<EntregaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorEstado(estadoRevision: string): Observable<EntregaDTO[]> {
    return this.http.get<EntregaDTO[]>(`${this.apiURL}/estado`, { params: { estadoRevision } });
  }

  contarPorZona(): Observable<ContarDTO[]> {
    return this.http.get<ContarDTO[]>(`${this.apiURL}/queries`);
  }

  intervenir(obj: IntervencionEntregaDTO): Observable<EntregaDTO> {
    return this.http.put<EntregaDTO>(`${this.apiURL}/intervencion`, obj);
  }
}
