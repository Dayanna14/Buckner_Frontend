import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RoleInsertDTO } from '../models/RoleInsertDTO';
import { RoleListDTO } from '../models/RoleListDTO';

@Injectable({
  providedIn: 'root',
})
export class Roleservice {
  private apiURL = `${environment.base}/api/roles`;

  constructor(private http: HttpClient) {}

  list(): Observable<RoleListDTO[]> {
    return this.http.get<RoleListDTO[]>(this.apiURL);
  }

  insert(obj: RoleInsertDTO): Observable<RoleListDTO> {
    return this.http.post<RoleListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<RoleListDTO> {
    return this.http.get<RoleListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: RoleInsertDTO): Observable<RoleListDTO> {
    return this.http.put<RoleListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Roles de una usuaria
  listarPorUsuario(userId: number): Observable<RoleListDTO[]> {
    return this.http.get<RoleListDTO[]>(`${this.apiURL}/usuario/${userId}`);
  }

  // Quiénes tienen un rol (ej. DELEGADA)
  listarPorRol(rol: string): Observable<RoleListDTO[]> {
    return this.http.get<RoleListDTO[]>(`${this.apiURL}/rol/${rol}`);
  }
}
