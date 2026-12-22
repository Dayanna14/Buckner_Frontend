import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AvisoInsertDTO } from '../models/AvisoInsertDTO';
import { AvisoListDTO } from '../models/AvisoListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Avisoservice {
  private apiURL = `${environment.base}/api/avisos`;

  constructor(private http: HttpClient) {}

  list(): Observable<AvisoListDTO[]> {
    return this.http.get<AvisoListDTO[]>(this.apiURL);
  }

  insert(obj: AvisoInsertDTO): Observable<AvisoListDTO> {
    return this.http.post<AvisoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AvisoListDTO> {
    return unoDe(this.list(), 'idAviso', id);
  }

  update(obj: AvisoInsertDTO): Observable<AvisoListDTO> {
    return this.http.put<AvisoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Avisos más recientes primero
  listarRecientes(): Observable<AvisoListDTO[]> {
    return this.http.get<AvisoListDTO[]>(`${this.apiURL}/activos`).pipe(
      map((l) => [...l].sort((a, b) => String(campo(b, 'fechaPublicacion') ?? '').localeCompare(String(campo(a, 'fechaPublicacion') ?? '')))),
    );
  }

  // Avisos que una chica aún no ha leído
  noLeidos(idUsuario: number): Observable<AvisoListDTO[]> {
    return forkJoin({
      activos: this.http.get<AvisoListDTO[]>(`${this.apiURL}/activos`),
      leidos: this.http.get<unknown[]>(`${environment.base}/api/avisos-lectura/usuario/${idUsuario}`),
    }).pipe(map(({ activos, leidos }) => {
      const ya = new Set(leidos.map((x) => Number(campo(x, 'idAviso'))));
      return activos.filter((a) => !ya.has(Number(campo(a, 'idAviso'))));
    }));
  }

  // RF-114: buscar por fechas y autora, con o sin los retirados
  buscar(inicio: string | null, fin: string | null, idAutora: number | null, incluirRetirados: boolean): Observable<AvisoListDTO[]> {
    const params: Record<string, string | number | boolean> = { incluirRetirados };
    if (inicio) params['inicio'] = inicio;
    if (fin) params['fin'] = fin;
    if (idAutora) params['idAutora'] = idAutora;
    return this.http.get<AvisoListDTO[]>(`${this.apiURL}/buscar`, { params });
  }
}
