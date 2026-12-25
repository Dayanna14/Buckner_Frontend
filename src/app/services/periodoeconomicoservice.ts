import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InformeMesDTO } from '../models/InformeMesDTO';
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

  // Los gastos en el orden del informe, el dinero y lo que falta revisar
  informe(mes: string): Observable<InformeMesDTO> {
    return this.http.get<InformeMesDTO>(`${this.apiURL}/${mes}/informe`);
  }

  cerrar(mes: string, aunConAvisos: boolean): Observable<InformeMesDTO> {
    return this.http.put<InformeMesDTO>(`${this.apiURL}/${mes}/cerrar`, null, { params: { aunConAvisos } });
  }

  reabrir(mes: string): Observable<InformeMesDTO> {
    return this.http.put<InformeMesDTO>(`${this.apiURL}/${mes}/reabrir`, null);
  }

  // Un número del talonario que se malogró: deja de salir como faltante
  anularRecibo(numero: number): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/recibos/${numero}/anular`, null);
  }

  guardar(obj: PeriodoEconomicoDTO): Observable<PeriodoEconomicoDTO> {
    return this.http.put<PeriodoEconomicoDTO>(this.apiURL, obj);
  }
}
