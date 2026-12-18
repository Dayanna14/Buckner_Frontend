import { Injectable } from '@angular/core';

// Enlace de WhatsApp (wa.me): abre WhatsApp con el mensaje ya escrito.
// No pide número: WhatsApp deja elegir el grupo de la casa. No pide clave.
@Injectable({
  providedIn: 'root',
})
export class Whatsappservice {
  enlace(texto: string): string {
    return `https://wa.me/?text=${encodeURIComponent(texto)}`;
  }

  enviar(texto: string): void {
    window.open(this.enlace(texto), '_blank', 'noopener');
  }
}
