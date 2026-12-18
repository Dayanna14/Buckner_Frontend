import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RestriccionAlimentariaDTO } from '../models/RestriccionAlimentariaDTO';
import { ParticipacionActividadDTO } from '../models/ParticipacionActividadDTO';

// Lo que necesita "Mi perfil": restricciones y actividades de una usuaria (solo lectura)
@Injectable({
  providedIn: 'root',
})
export class Perfilservice {
  private base = environment.base;

  constructor(private http: HttpClient) {}

  restricciones(idUsuario: number): Observable<RestriccionAlimentariaDTO[]> {
    return this.http.get<RestriccionAlimentariaDTO[]>(`${this.base}/api/restricciones/usuario/${idUsuario}`);
  }

  actividades(idUsuario: number): Observable<ParticipacionActividadDTO[]> {
    return this.http.get<ParticipacionActividadDTO[]>(`${this.base}/api/participaciones/usuario/${idUsuario}`);
  }
}
