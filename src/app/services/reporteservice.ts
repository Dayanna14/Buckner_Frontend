import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { GastoPorMesDTO } from '../models/GastoPorMesDTO';
import { DesacuerdoLimpiezaDTO } from '../models/DesacuerdoLimpiezaDTO';
import { ContarDTO } from '../models/ContarDTO';
import { MontoDTO } from '../models/MontoDTO';
import { DistribucionDTO } from '../models/DistribucionDTO';
import { CantidadProductoDTO } from '../models/CantidadProductoDTO';
import { MovimientoResidenteDTO } from '../models/MovimientoResidenteDTO';
import { EntregaAtrasadaDTO } from '../models/EntregaAtrasadaDTO';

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

  // RF-145: entregas de limpieza que pasaron su plazo
  entregasAtrasadas(): Observable<EntregaAtrasadaDTO[]> {
    return this.http.get<EntregaAtrasadaDTO[]>(`${this.apiURL}/entregas-atrasadas`);
  }

  // RF-146: zonas con más rechazos
  rechazosPorArea(): Observable<ContarDTO[]> {
    return this.http.get<ContarDTO[]>(`${this.apiURL}/rechazos-por-area`);
  }

  // RF-147: tareas de cada chica por actividad
  distribucion(inicio: string, fin: string): Observable<DistribucionDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return this.http.get<DistribucionDTO[]>(`${this.apiURL}/distribucion`, { params });
  }

  // RF-149: productos que más se consumen
  mayorConsumo(inicio: string, fin: string): Observable<CantidadProductoDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return this.http.get<CantidadProductoDTO[]>(`${this.apiURL}/mayor-consumo`, { params });
  }

  // RF-132 y RF-151: gasto de cada mes para comparar
  gastosPorMes(inicio: string, fin: string): Observable<MontoDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return this.http.get<MontoDTO[]>(`${this.apiURL}/gastos-por-mes`, { params });
  }

  // RF-142: ingresos y egresos de residentes en el periodo
  ingresosEgresos(inicio: string, fin: string): Observable<MovimientoResidenteDTO[]> {
    const params = new HttpParams().set('inicio', inicio).set('fin', fin);
    return this.http.get<MovimientoResidenteDTO[]>(`${this.apiURL}/ingresos-egresos`, { params });
  }
}
