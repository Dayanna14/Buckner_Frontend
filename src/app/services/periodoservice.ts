import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { Roleservice } from './roleservice';
import { environment } from '../../environments/environment';
import { PeriodoDelegadaDTO } from '../models/PeriodoDelegadaDTO';
import { ContarDTO } from '../models/ContarDTO';

@Injectable({
  providedIn: 'root',
})
export class Periodoservice {
  private apiURL = `${environment.base}/api/periodos-delegada`;

  constructor(private http: HttpClient) {}

  list(): Observable<PeriodoDelegadaDTO[]> {
    return this.http.get<PeriodoDelegadaDTO[]>(this.apiURL);
  }

  insert(obj: PeriodoDelegadaDTO): Observable<PeriodoDelegadaDTO> {
    return this.http.post<PeriodoDelegadaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<PeriodoDelegadaDTO> {
    return this.http.get<PeriodoDelegadaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: PeriodoDelegadaDTO): Observable<PeriodoDelegadaDTO> {
    return this.http.put<PeriodoDelegadaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Guarda el período y deja el rol DELEGADA de acuerdo con su estado:
  // ACTIVA → la usuaria recibe el rol · FINALIZADA o ANTICIPADA → se le quita.
  // (El backend también lo hace solo cada día a las 00:05 para los períodos PROGRAMADA que empiezan.)
  // Si el rol no se puede ajustar, el período igual queda guardado y se devuelve el motivo en "aviso".
  private readonly rS = inject(Roleservice);

  guardarConRol(obj: PeriodoDelegadaDTO, esNuevo: boolean): Observable<PeriodoDelegadaDTO & { aviso?: string }> {
    const guardar = esNuevo ? this.insert({ ...obj, idPeriodo: null }) : this.update(obj);
    return guardar.pipe(
      switchMap((p) => this.rS.listarPorUsuario(p.idUsuario!).pipe(
        switchMap((roles) => {
          const rol = roles.find((r) => r.rol === 'DELEGADA');
          if (p.estado === 'ACTIVA' && !rol) {
            return this.rS.insert({ id: null, rol: 'DELEGADA', userId: p.idUsuario! }).pipe(map(() => p));
          }
          if ((p.estado === 'FINALIZADA' || p.estado === 'ANTICIPADA') && rol) {
            return this.rS.delete(rol.id).pipe(map(() => p));
          }
          return of(p);
        }),
        catchError((err) => of({ ...p, aviso: 'El período se guardó, pero no se pudo ajustar el rol DELEGADA: ' + (err?.error?.message ?? 'revisa la pestaña Roles.') }))
      ))
    );
  }

  // Cuántos períodos tuvo cada delegada (gráfico "Periodos por delegada")
  contarPorUsuaria(): Observable<ContarDTO[]> {
    return this.http.get<ContarDTO[]>(`${this.apiURL}/queries`);
  }
}
