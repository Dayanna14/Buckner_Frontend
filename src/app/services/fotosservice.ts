import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, map, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

// Sube las fotos de evidencia y devuelve su link público.
// 1) Supabase Storage (código abierto), si está configurado en environment.supabase { url, anonKey, bucket }.
// 2) Si no, la cuenta de Cloudinary que ya usaba el proyecto.
// Antes de subir, la foto se achica en el navegador (máx. 1600 px, JPG) para que suba rápido.
@Injectable({
  providedIn: 'root',
})
export class Fotosservice {
  private readonly http = inject(HttpClient);
  private readonly supa = (environment as any).supabase as { url: string; anonKey: string; bucket: string } | undefined;
  private readonly cloud = (environment as any).cloudinary as { cloudName: string; uploadPreset: string } | undefined;

  get configurado(): boolean {
    return this.usaSupabase || !!(this.cloud?.cloudName && this.cloud?.uploadPreset);
  }

  get usaSupabase(): boolean {
    return !!(this.supa?.url && this.supa?.anonKey && this.supa?.bucket);
  }

  // carpeta: "limpieza", "comprobantes"…
  subir(archivo: File, carpeta: string): Observable<string> {
    return from(this.achicar(archivo)).pipe(switchMap((foto) => (this.usaSupabase ? this.aSupabase(foto, carpeta) : this.aCloudinary(foto, carpeta))));
  }

  private aSupabase(foto: Blob, carpeta: string): Observable<string> {
    const s = this.supa!;
    const ruta = `${carpeta}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`;
    return this.http
      .post(`${s.url}/storage/v1/object/${s.bucket}/${ruta}`, foto, {
        headers: { apikey: s.anonKey, 'Content-Type': 'image/jpeg' },
      })
      .pipe(map(() => `${s.url}/storage/v1/object/public/${s.bucket}/${ruta}`));
  }

  private aCloudinary(foto: Blob, carpeta: string): Observable<string> {
    const datos = new FormData();
    datos.append('file', foto, 'evidencia.jpg');
    datos.append('upload_preset', this.cloud!.uploadPreset);
    datos.append('folder', `redbeca/${carpeta}`);
    return this.http
      .post<{ secure_url: string }>(`https://api.cloudinary.com/v1_1/${this.cloud!.cloudName}/image/upload`, datos)
      .pipe(map((r) => r.secure_url));
  }

  private achicar(archivo: File): Promise<Blob> {
    return new Promise((ok) => {
      const img = new Image();
      const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => ok(b ?? archivo), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); ok(archivo); };
      img.src = url;
    });
  }
}
