import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { UsersInsertDTO } from '../models/UsersInsertDTO';
import { UsersListDTO } from '../models/UsersListDTO';

@Injectable({
  providedIn: 'root',
})
export class Usersservice {
  private apiURL = `${environment.base}/api/usuarios`;

  constructor(private http: HttpClient) {}

  list(): Observable<UsersListDTO[]> {
    return this.http.get<UsersListDTO[]>(this.apiURL);
  }

  insert(obj: UsersInsertDTO): Observable<UsersListDTO> {
    return this.http.post<UsersListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<UsersListDTO> {
    return this.http.get<UsersListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: UsersInsertDTO): Observable<UsersListDTO> {
    return this.http.put<UsersListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Datos de quien inició sesión
  yo(): Observable<UsersListDTO> {
    return this.http.get<UsersListDTO>(`${this.apiURL}/yo`);
  }

  // Chicas con cuenta activa
  listarActivas(): Observable<UsersListDTO[]> {
    return this.http.get<UsersListDTO[]>(`${this.apiURL}/activas`);
  }

  // Buscar por apodo
  buscarPorApodo(apodo: string): Observable<UsersListDTO[]> {
    const params = new HttpParams().set('apodo', apodo);
    return this.http.get<UsersListDTO[]>(`${this.apiURL}/buscar`, { params });
  }

  // Activar o desactivar una cuenta
  cambiarEstado(id: number, enabled: boolean): Observable<UsersListDTO> {
    const params = new HttpParams().set('enabled', String(enabled));
    return this.http.patch<UsersListDTO>(`${this.apiURL}/${id}/estado`, null, { params });
  }
}
