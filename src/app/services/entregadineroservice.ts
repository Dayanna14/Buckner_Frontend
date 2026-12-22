import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EntregaDineroInsertDTO } from '../models/EntregaDineroInsertDTO';
import { EntregaDineroListDTO } from '../models/EntregaDineroListDTO';

@Injectable({
  providedIn: 'root',
})
export class Entregadineroservice {
  private apiURL = `${environment.base}/api/entregas-dinero`;

  constructor(private http: HttpClient) {}

  list(): Observable<EntregaDineroListDTO[]> {
    return this.http.get<EntregaDineroListDTO[]>(this.apiURL);
  }

  insert(obj: EntregaDineroInsertDTO): Observable<EntregaDineroListDTO> {
    return this.http.post<EntregaDineroListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<EntregaDineroListDTO> {
    return this.http.get<EntregaDineroListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: EntregaDineroInsertDTO): Observable<EntregaDineroListDTO> {
    return this.http.put<EntregaDineroListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Dinero entregado para una lista de compras
  listarPorLista(idLista: number): Observable<EntregaDineroListDTO[]> {
    return this.http.get<EntregaDineroListDTO[]>(`${this.apiURL}/lista/${idLista}`);
  }
}
