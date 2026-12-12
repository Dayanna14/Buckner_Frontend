import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ProductoInsertDTO } from '../models/ProductoInsertDTO';
import { ProductoListDTO } from '../models/ProductoListDTO';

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
    return this.http.get<ProductoListDTO>(`${this.apiURL}/codigo/${codigoBarras}`);
  }

  // Productos de la despensa por acabarse
  porAcabarse(): Observable<ProductoListDTO[]> {
    return this.http.get<ProductoListDTO[]>(`${this.apiURL}/por-acabarse`);
  }
}
