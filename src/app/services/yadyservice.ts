import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export type ModoYady = 'CHAT' | 'RESUMEN' | 'AVISO';

// Yady: la app le pregunta al backend, y el backend le pregunta a Gemini con los datos de la casa.
// La clave de Gemini nunca pasa por el frontend.
@Injectable({
  providedIn: 'root',
})
export class Yadyservice {
  private apiURL = `${environment.base}/api/yady`;

  constructor(private http: HttpClient) {}

  preguntar(modo: ModoYady, pregunta: string = ''): Observable<string> {
    return this.http.post<{ respuesta: string }>(this.apiURL, { modo, pregunta }).pipe(map((r) => r.respuesta));
  }
}
