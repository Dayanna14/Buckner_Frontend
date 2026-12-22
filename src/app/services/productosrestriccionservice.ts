import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ProductoRestriccionDTO } from '../models/ProductoRestriccionDTO';

// /api/productos-restriccion (bloque 4: despensa)
@Injectable({
  providedIn: 'root',
})
export class Productosrestriccionservice {
  private apiURL = `${environment.base}/api/productos-restriccion`;

  constructor(private http: HttpClient) {}

  list(): Observable<ProductoRestriccionDTO[]> {
    return this.http.get<ProductoRestriccionDTO[]>(this.apiURL);
  }

  insert(obj: ProductoRestriccionDTO): Observable<ProductoRestriccionDTO> {
    return this.http.post<ProductoRestriccionDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ProductoRestriccionDTO> {
    return this.http.get<ProductoRestriccionDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ProductoRestriccionDTO): Observable<ProductoRestriccionDTO> {
    return this.http.put<ProductoRestriccionDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorRestriccion(idRestriccion: number): Observable<ProductoRestriccionDTO[]> {
    return this.http.get<ProductoRestriccionDTO[]>(`${this.apiURL}/restriccion/${idRestriccion}`);
  }
}
