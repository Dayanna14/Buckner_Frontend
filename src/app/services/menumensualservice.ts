import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MenuMensualInsertDTO } from '../models/MenuMensualInsertDTO';
import { MenuMensualListDTO } from '../models/MenuMensualListDTO';

@Injectable({
  providedIn: 'root',
})
export class Menumensualservice {
  private apiURL = `${environment.base}/api/menus`;

  constructor(private http: HttpClient) {}

  list(): Observable<MenuMensualListDTO[]> {
    return this.http.get<MenuMensualListDTO[]>(this.apiURL);
  }

  insert(obj: MenuMensualInsertDTO): Observable<MenuMensualListDTO> {
    return this.http.post<MenuMensualListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<MenuMensualListDTO> {
    return this.http.get<MenuMensualListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: MenuMensualInsertDTO): Observable<MenuMensualListDTO> {
    return this.http.put<MenuMensualListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Menú de un mes (fecha "AAAA-MM-01")
  buscarPorMes(mes: string): Observable<MenuMensualListDTO> {
    const params = new HttpParams().set('mes', mes);
    return this.http.get<MenuMensualListDTO>(`${this.apiURL}/mes`, { params });
  }
}
