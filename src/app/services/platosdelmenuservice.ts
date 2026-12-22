import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlatoDelMenuDTO } from '../models/PlatoDelMenuDTO';

// /api/platos-menu (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Platosdelmenuservice {
  private apiURL = `${environment.base}/api/platos-menu`;

  constructor(private http: HttpClient) {}

  list(): Observable<PlatoDelMenuDTO[]> {
    return this.http.get<PlatoDelMenuDTO[]>(this.apiURL);
  }

  insert(obj: PlatoDelMenuDTO): Observable<PlatoDelMenuDTO> {
    return this.http.post<PlatoDelMenuDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<PlatoDelMenuDTO> {
    return this.http.get<PlatoDelMenuDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PlatoDelMenuDTO): Observable<PlatoDelMenuDTO> {
    return this.http.put<PlatoDelMenuDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorMenu(idMenu: number): Observable<PlatoDelMenuDTO[]> {
    return this.http.get<PlatoDelMenuDTO[]>(`${this.apiURL}/menu/${idMenu}`);
  }
}
