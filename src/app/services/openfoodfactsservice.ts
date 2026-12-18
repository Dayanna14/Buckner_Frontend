import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of, catchError } from 'rxjs';

// Lo que nos interesa de un producto de Open Food Facts
export interface ProductoOFF {
  codigo: string;
  nombre: string;
  marca: string;
  cantidad: string;
  foto: string | null;
  categoria: string; // ya traducida a las categorías de RedBeca
}

// API pública de Open Food Facts: con el código de barras devuelve el nombre, la marca y la foto.
// Es gratis, no pide clave y acepta llamadas desde el navegador.
@Injectable({
  providedIn: 'root',
})
export class Openfoodfactsservice {
  private apiURL = 'https://world.openfoodfacts.org/api/v2/product';
  private campos = 'product_name,product_name_es,generic_name_es,brands,quantity,image_front_small_url,image_front_url,categories_tags';

  constructor(private http: HttpClient) {}

  // Devuelve null si el código no está en Open Food Facts
  buscar(codigo: string): Observable<ProductoOFF | null> {
    const c = codigo.trim();
    if (!/^\d{6,14}$/.test(c)) return of(null);
    return this.http.get<any>(`${this.apiURL}/${c}.json`, { params: { fields: this.campos } }).pipe(
      map((r) => {
        if (r?.status !== 1 || !r.product) return null;
        const p = r.product;
        const nombre = (p.product_name_es || p.product_name || p.generic_name_es || '').trim();
        if (!nombre) return null;
        return {
          codigo: c,
          nombre: nombre.slice(0, 60),
          marca: (p.brands ?? '').split(',')[0].trim(),
          cantidad: p.quantity ?? '',
          foto: p.image_front_small_url ?? p.image_front_url ?? null,
          categoria: this.categoria(p.categories_tags ?? []),
        };
      }),
      catchError(() => of(null)),
    );
  }

  // Pasa las categorías de Open Food Facts (en inglés) a las de la casa
  private categoria(tags: string[]): string {
    const t = tags.join(' ');
    if (/meat|poultry|chicken|fish|seafood|sausage|egg/.test(t)) return 'Carnes';
    if (/vegetable|fruit|legume|potato/.test(t)) return 'Verduras';
    if (/clean|detergent|soap|household|dish|laundry|bleach/.test(t)) return 'Limpieza';
    if (tags.length) return 'Abarrotes';
    return 'Otros';
  }
}
