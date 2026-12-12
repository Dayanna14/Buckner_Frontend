import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AvisoLecturaInsertDTO } from '../models/AvisoLecturaInsertDTO';
import { AvisoLecturaListDTO } from '../models/AvisoLecturaListDTO';

@Injectable({
  providedIn: 'root',
})
export class Avisolecturaservice {
  private apiURL = `${environment.base}/api/lecturas`;

  constructor(private http: HttpClient) {}

  list(): Observable<AvisoLecturaListDTO[]> {
    return this.http.get<AvisoLecturaListDTO[]>(this.apiURL);
  }

  insert(obj: AvisoLecturaInsertDTO): Observable<AvisoLecturaListDTO> {
    return this.http.post<AvisoLecturaListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AvisoLecturaListDTO> {
    return this.http.get<AvisoLecturaListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: AvisoLecturaInsertDTO): Observable<AvisoLecturaListDTO> {
    return this.http.put<AvisoLecturaListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Cuántas chicas ya leyeron un aviso
  contarLecturas(idAviso: number): Observable<number> {
    return this.http.get<number>(`${this.apiURL}/contar/${idAviso}`);
  }

  // Si una chica ya leyó un aviso
  yaLeyo(idAviso: number, idUsuario: number): Observable<boolean> {
    const params = new HttpParams().set('idAviso', String(idAviso)).set('idUsuario', String(idUsuario));
    return this.http.get<boolean>(`${this.apiURL}/ya-leyo`, { params });
  }
}
