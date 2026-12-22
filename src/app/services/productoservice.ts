import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, switchMap, throwError } from 'rxjs';
import { ProductoDTO } from '../models/ProductoDTO';
import { environment } from '../../environments/environment';
import { ProductoInsertDTO } from '../models/ProductoInsertDTO';
import { ProductoListDTO } from '../models/ProductoListDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Productoservice {
  private apiURL = `${environment.base}/api/productos`;

  constructor(private http: HttpClient) {}

  list(): Observable<ProductoListDTO[]> {
    return this.http.get<ProductoListDTO[]>(this.apiURL);
  }

  insert(obj: ProductoInsertDTO): Observable<ProductoListDTO> {
    return this.http.post<ProductoListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ProductoListDTO> {
    return this.http.get<ProductoListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ProductoInsertDTO): Observable<ProductoListDTO> {
    return this.http.put<ProductoListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Buscar producto al escanear su código
  buscarPorCodigoBarras(codigoBarras: string): Observable<ProductoListDTO> {
    return this.list().pipe(
      switchMap((l) => {
        const p = l.find((x) => String(campo(x, 'codigoBarras') ?? '') === codigoBarras.trim());
        return p ? of(p) : throwError(() => ({ status: 404, error: { message: 'Ese código no está registrado.' } }));
      }),
    );
  }

  // Productos de la despensa por acabarse
  porAcabarse(): Observable<ProductoListDTO[]> {
    return filtrar(this.list(), (p) => campo(p, 'activo') !== false && this.porAgotarse(p as unknown as ProductoDTO));
  }

  // Por agotarse: llegó al stock mínimo, o le quedan 3 días o menos según su consumo diario
  private porAgotarse(p: ProductoDTO): boolean {
    const s = Number(p.stockEstimado ?? 0);
    if (p.stockMinimo != null) return s <= Number(p.stockMinimo);
    if (p.consumoDiario) return s / Number(p.consumoDiario) <= 3;
    return s <= 0;
  }
}
