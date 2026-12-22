import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlatoRepetidoDTO } from '../models/PlatoRepetidoDTO';
import { MenuSemanalDTO } from '../models/MenuSemanalDTO';

// /api/menus-semanales (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Menussemanalesservice {
  private apiURL = `${environment.base}/api/menus-semanales`;

  constructor(private http: HttpClient) {}

  list(): Observable<MenuSemanalDTO[]> {
    return this.http.get<MenuSemanalDTO[]>(this.apiURL);
  }

  insert(obj: MenuSemanalDTO): Observable<MenuSemanalDTO> {
    return this.http.post<MenuSemanalDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<MenuSemanalDTO> {
    return this.http.get<MenuSemanalDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: MenuSemanalDTO): Observable<MenuSemanalDTO> {
    return this.http.put<MenuSemanalDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Propuesta automática de la semana que contiene la fecha (queda PROPUESTO)
  generar(fecha: string, regenerar: boolean = false): Observable<MenuSemanalDTO> {
    return this.http.post<MenuSemanalDTO>(`${this.apiURL}/generar`, null, { params: { fecha, regenerar } });
  }

  repetidos(idMenu: number, dias: number = 30): Observable<PlatoRepetidoDTO[]> {
    return this.http.get<PlatoRepetidoDTO[]>(`${this.apiURL}/repetidos/${idMenu}`, { params: { dias } });
  }
}
