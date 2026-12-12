import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { GastoPorMesDTO } from '../models/GastoPorMesDTO';
import { DesacuerdoLimpiezaDTO } from '../models/DesacuerdoLimpiezaDTO';

@Injectable({
  providedIn: 'root',
})
export class Reporteservice {
  private apiURL = `${environment.base}/api/reportes`;

  constructor(private http: HttpClient) {}

  // Gasto por mes y tipo de compra (fechas "AAAA-MM-DD")
  gastoPorMes(inicio: string, fin: string): Observable<GastoPorMesDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return this.http.get<GastoPorMesDTO[]>(`${this.apiURL}/gasto-por-mes`, { params });
  }

  // Turnos de limpieza con más rechazos
  desacuerdosLimpieza(): Observable<DesacuerdoLimpiezaDTO[]> {
    return this.http.get<DesacuerdoLimpiezaDTO[]>(`${this.apiURL}/desacuerdos-limpieza`);
  }
}
