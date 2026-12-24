import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PendienteCasaDTO } from '../models/PendienteCasaDTO';
import { RespuestaPendienteDTO } from '../models/RespuestaPendienteDTO';

// /api/pendientes: lo que antes se avisaba por WhatsApp (platos sucios, cosas sin guardar, «no tocar»…)
@Injectable({
  providedIn: 'root',
})
export class Pendientesservice {
  private apiURL = `${environment.base}/api/pendientes`;

  constructor(private http: HttpClient) {}

  list(): Observable<PendienteCasaDTO[]> {
    return this.http.get<PendienteCasaDTO[]>(this.apiURL);
  }

  insert(obj: PendienteCasaDTO): Observable<PendienteCasaDTO> {
    return this.http.post<PendienteCasaDTO>(this.apiURL, obj);
  }

  listarAbiertos(): Observable<PendienteCasaDTO[]> {
    return this.http.get<PendienteCasaDTO[]>(`${this.apiURL}/abiertos`);
  }

  // Los que me falta responder
  listarPorResponder(): Observable<PendienteCasaDTO[]> {
    return this.http.get<PendienteCasaDTO[]>(`${this.apiURL}/por-responder`);
  }

  marcarVisto(id: number): Observable<void> {
    return this.http.put<void>(`${this.apiURL}/${id}/visto`, {});
  }

  responder(id: number, respuesta: string): Observable<PendienteCasaDTO> {
    return this.http.put<PendienteCasaDTO>(`${this.apiURL}/${id}/responder`, { respuesta });
  }

  resolver(id: number): Observable<PendienteCasaDTO> {
    return this.http.put<PendienteCasaDTO>(`${this.apiURL}/${id}/resolver`, {});
  }

  listarRespuestas(id: number): Observable<RespuestaPendienteDTO[]> {
    return this.http.get<RespuestaPendienteDTO[]>(`${this.apiURL}/${id}/respuestas`);
  }
}
