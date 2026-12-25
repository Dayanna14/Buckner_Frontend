import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PeriodoEconomicoDTO } from '../models/PeriodoEconomicoDTO';

// El dinero del mes: lo que llegó, la comisión, el saldo y su devolución
@Injectable({
  providedIn: 'root',
})
export class Periodoeconomicoservice {
  private apiURL = `${environment.base}/api/periodos-economicos`;

  constructor(private http: HttpClient) {}

  // mes: AAAA-MM. Si todavía no se anotó nada, llega en cero
  buscarMes(mes: string): Observable<PeriodoEconomicoDTO> {
    return this.http.get<PeriodoEconomicoDTO>(`${this.apiURL}/${mes}`);
  }

  guardar(obj: PeriodoEconomicoDTO): Observable<PeriodoEconomicoDTO> {
    return this.http.put<PeriodoEconomicoDTO>(this.apiURL, obj);
  }
}
