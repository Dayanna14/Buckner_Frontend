import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CompraProductoDTO, PrecioProductoDTO, ProductoReconocidoDTO } from '../models/CompraProductoDTO';

// Los productos de un comprobante (/api/compras-productos)
@Injectable({
  providedIn: 'root',
})
export class Compraproductoservice {
  private apiURL = `${environment.base}/api/compras-productos`;

  constructor(private http: HttpClient) {}

  // Qué producto es cada renglón, en el mismo orden
  reconocer(renglones: Partial<CompraProductoDTO>[]): Observable<ProductoReconocidoDTO[]> {
    return this.http.post<ProductoReconocidoDTO[]>(`${this.apiURL}/reconocer`, renglones);
  }

  ultimosPrecios(): Observable<PrecioProductoDTO[]> {
    return this.http.get<PrecioProductoDTO[]>(`${this.apiURL}/precios`);
  }

  // Todos los precios de los últimos seis meses, del más antiguo al más nuevo
  historial(): Observable<PrecioProductoDTO[]> {
    return this.http.get<PrecioProductoDTO[]>(`${this.apiURL}/historial`);
  }

  // Productos de la lista que ya subieron a la despensa
  yaIngresados(idLista: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiURL}/lista/${idLista}`);
  }
}
