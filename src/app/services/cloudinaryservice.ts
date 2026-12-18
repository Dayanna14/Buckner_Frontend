import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

// Cloudinary: guarda las fotos en internet y devuelve su link.
// Se sube directo desde el navegador con un "upload preset" sin firma (cuenta gratis).
@Injectable({
  providedIn: 'root',
})
export class Cloudinaryservice {
  private cfg = environment.cloudinary;

  constructor(private http: HttpClient) {}

  get configurado(): boolean {
    return !!(this.cfg?.cloudName && this.cfg?.uploadPreset);
  }

  // carpeta: "zonas" o "facturas"
  subir(archivo: File, carpeta: string): Observable<string> {
    const datos = new FormData();
    datos.append('file', archivo);
    datos.append('upload_preset', this.cfg.uploadPreset);
    datos.append('folder', `redbeca/${carpeta}`);
    return this.http
      .post<{ secure_url: string }>(`https://api.cloudinary.com/v1_1/${this.cfg.cloudName}/image/upload`, datos)
      .pipe(map((r) => r.secure_url));
  }
}
