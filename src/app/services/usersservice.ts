import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, switchMap } from 'rxjs';
import { CambioPasswordDTO } from '../models/CambioPasswordDTO';
import { environment } from '../../environments/environment';
import { UsersInsertDTO } from '../models/UsersInsertDTO';
import { UsersListDTO } from '../models/UsersListDTO';
import { PreferenciasDTO } from '../models/PreferenciasDTO';

@Injectable({
  providedIn: 'root',
})
export class Usersservice {
  private apiURL = `${environment.base}/api/users`;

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

  // La usuaria cambia sus propias preferencias (Mi perfil)
  cambiarMisPreferencias(obj: PreferenciasDTO): Observable<UsersListDTO> {
    return this.http.put<UsersListDTO>(`${this.apiURL}/mis-preferencias`, obj);
  }

  // Cumpleaños «MM-DD» (null lo borra): cada una el suyo, o la administración el de cualquiera
  cambiarCumpleanos(id: number, cumpleanos: string | null): Observable<UsersListDTO> {
    return this.http.put<UsersListDTO>(`${this.apiURL}/${id}/cumpleanos`, { cumpleanos });
  }

  // Datos de quien inició sesión. El backend no tiene /yo: se busca por su usuario en la lista
  yo(): Observable<UsersListDTO> {
    const username = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('username') : '') ?? '';
    return this.list().pipe(
      map((lista) => {
        const yo = lista.find((u) => u.username?.toLowerCase() === username.toLowerCase());
        if (!yo) throw new Error('No se encontró la usuaria de la sesión.');
        return yo;
      })
    );
  }

  // Chicas con cuenta activa
  listarActivas(): Observable<UsersListDTO[]> {
    return this.http.get<UsersListDTO[]>(`${this.apiURL}/activas`);
  }

  // Buscar por apodo (el backend no tiene /buscar: se filtra aquí)
  buscarPorApodo(apodo: string): Observable<UsersListDTO[]> {
    const texto = apodo.trim().toLowerCase();
    return this.list().pipe(map((lista) => lista.filter((u) => u.apodo?.toLowerCase().includes(texto))));
  }

  // Activar una cuenta. El PUT del backend pide contraseña: la asistenta pone una temporal
  // (la chica la cambia al entrar). Para dar de baja se usa darDeBaja().
  cambiarEstado(id: number, enabled: boolean, passwordTemporal: string): Observable<UsersListDTO> {
    return this.listId(id).pipe(
      // al volver a activarla se limpia la fecha de egreso que puso la baja
      switchMap((u) => this.http.put<UsersListDTO>(this.apiURL, { ...u, enabled, password: passwordTemporal, fechaEgreso: enabled ? null : u.fechaEgreso }))
    );
  }

  // La asistenta crea una cuenta. El POST es el registro público (nace desactivada y con rol USUARIA
  // y sus 4 actividades), así que después se activa con un PUT que pone la contraseña temporal:
  // como es distinta a la del registro, el backend marca que debe cambiarla al entrar.
  crearPorAdmin(obj: UsersInsertDTO, claveTemporal: string): Observable<UsersListDTO> {
    const alAzar = 'Reg-' + crypto.randomUUID();
    return this.insert({ ...obj, id: null, password: alAzar }).pipe(
      switchMap((creada) => this.update({ ...obj, id: creada.id, password: claveTemporal, enabled: true }))
    );
  }

  // Baja de una usuaria: el DELETE del backend no borra, la desactiva y pone su fecha de egreso
  darDeBaja(id: number): Observable<void> {
    return this.delete(id);
  }

  // Sin inducción completa todavía
  listarInduccionPendiente(): Observable<UsersListDTO[]> {
    return this.http.get<UsersListDTO[]>(`${this.apiURL}/induccion-pendiente`);
  }

  // La asistenta pone una contraseña temporal (si la chica la olvidó)
  restablecerPassword(id: number, obj: CambioPasswordDTO): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/${id}/restablecer-contrasena`, obj);
  }
}
