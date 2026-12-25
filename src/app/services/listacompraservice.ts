import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ListaCompraInsertDTO } from '../models/ListaCompraInsertDTO';
import { CalculoCompraDTO } from '../models/CalculoCompraDTO';
import { ListaCompraListDTO } from '../models/ListaCompraListDTO';

import { campo, filtrar } from './consultas-util';
import { esListaPersonal } from '../components/listacompracomponent/aseo-util';
@Injectable({
  providedIn: 'root',
})
export class Listacompraservice {
  private apiURL = `${environment.base}/api/listas-compra`;

  constructor(private http: HttpClient) {}

  // Listas de la casa (las de aseo personal van aparte, en personales())
  list(): Observable<ListaCompraListDTO[]> {
    return filtrar(this.todas(), (l) => !esListaPersonal(l));
  }

  // Listas de aseo personal: el backend solo devuelve las de la chica (o todas si es la administración)
  personales(): Observable<ListaCompraListDTO[]> {
    return filtrar(this.todas(), (l) => esListaPersonal(l));
  }

  private todas(): Observable<ListaCompraListDTO[]> {
    return this.http.get<ListaCompraListDTO[]>(this.apiURL);
  }

  insert(obj: ListaCompraInsertDTO): Observable<ListaCompraListDTO> {
    return this.http.post<ListaCompraListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ListaCompraListDTO> {
    return this.http.get<ListaCompraListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ListaCompraInsertDTO): Observable<ListaCompraListDTO> {
    return this.http.put<ListaCompraListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Listas por tipo (semanal, mensual...)
  listarPorTipo(tipo: string): Observable<ListaCompraListDTO[]> {
    return filtrar(this.list(), (l) => String(campo(l, 'tipo')) === tipo);
  }

  // RF-75 a RF-77: lista semanal desde el menú aprobado, por número de residentes y descontando la despensa
  generar(idMenuSemanal: number, personas: number | null): Observable<ListaCompraListDTO> {
    const params: Record<string, number> = personas ? { idMenuSemanal, personas } : { idMenuSemanal };
    return this.http.post<ListaCompraListDTO>(`${this.apiURL}/generar`, null, { params });
  }

  // La compra del mes: crea la lista de Makro o completa la que ya está
  armarMakro(): Observable<ListaCompraListDTO> {
    return this.http.post<ListaCompraListDTO>(`${this.apiURL}/makro`, null);
  }

  calculo(idMenuSemanal: number, personas: number | null): Observable<CalculoCompraDTO[]> {
    const params: Record<string, number> = personas ? { idMenuSemanal, personas } : { idMenuSemanal };
    return this.http.get<CalculoCompraDTO[]>(`${this.apiURL}/calculo`, { params });
  }
}
