import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ProductoDTO } from '../models/ProductoDTO';

// /api/productos (bloque 4: despensa)
@Injectable({
  providedIn: 'root',
})
export class Productosservice {
  private apiURL = `${environment.base}/api/productos`;

  constructor(private http: HttpClient) {}

  list(): Observable<ProductoDTO[]> {
    return this.http.get<ProductoDTO[]>(this.apiURL);
  }

  insert(obj: ProductoDTO): Observable<ProductoDTO> {
    return this.http.post<ProductoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ProductoDTO> {
    return this.http.get<ProductoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: ProductoDTO): Observable<ProductoDTO> {
    return this.http.put<ProductoDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }
}
