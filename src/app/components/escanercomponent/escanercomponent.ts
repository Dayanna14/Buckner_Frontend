import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { IScannerControls } from '@zxing/browser';

// Ventanita «Escanear producto»: abre la cámara y lee el código de barras.
// Usa BarcodeDetector (nativo de Chrome y Android) y, si el navegador no lo tiene (Safari, Firefox), ZXing.
// Al leer un código se cierra sola y devuelve el código.
@Component({
  selector: 'app-escanercomponent',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="escaner">
      <h2>📷 Escanear producto</h2>
      <p class="sub">Apunta la cámara al código de barras.</p>
      <div class="visor">
        <video #video playsinline muted></video>
        <span class="marco"></span>
        @if (estado) { <p class="estado">{{ estado }}</p> }
      </div>
      <p class="o">o escríbelo</p>
      <div class="manual">
        <input [(ngModel)]="manual" (keyup.enter)="usarManual()" inputmode="numeric" placeholder="7750106002608" class="mono" />
        <button mat-flat-button type="button" (click)="usarManual()" [disabled]="!manual.trim()">Usar</button>
      </div>
      <div class="acciones"><button mat-stroked-button type="button" (click)="cerrar()">Cancelar</button></div>
    </div>
  `,
  styles: `
    .escaner { box-sizing: border-box; padding: 22px; width: min(420px, 90vw); color: var(--rb-blanco, #fff); }
    h2 { margin: 0; font-family: 'Fraunces', serif; }
    .sub, .o { margin: 4px 0 14px; color: var(--rb-niebla, #9fb3d1); font-size: 14px; }
    .o { text-align: center; margin: 14px 0 8px; }
    .visor { position: relative; border-radius: 20px; overflow: hidden; background: #050816; aspect-ratio: 4 / 3; }
    video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .marco { position: absolute; inset: 28% 12%; border: 3px solid #cba2ea; border-radius: 16px; box-shadow: 0 0 0 999px rgba(5, 8, 22, 0.35); }
    .estado { position: absolute; left: 0; right: 0; bottom: 8px; margin: 0; text-align: center; font-size: 13px; }
    .manual { display: flex; gap: 8px; }
    .manual input { flex: 1; min-width: 0; padding: 10px 14px; border-radius: 16px; border: 1px solid rgba(159, 179, 209, 0.3); background: transparent; color: inherit; }
    .acciones { display: flex; justify-content: flex-end; margin-top: 16px; }
  `,
})
export class Escanercomponent implements OnInit, OnDestroy {
  @ViewChild('video', { static: true }) video!: ElementRef<HTMLVideoElement>;
  estado: string = 'Abriendo la cámara…';
  manual: string = '';
  private stream: MediaStream | null = null;
  private controles: IScannerControls | null = null;
  private activo = true;

  constructor(private ref: MatDialogRef<Escanercomponent, string>, private cdr: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.avisar('Este navegador no deja usar la cámara. Escribe el código.');
      return;
    }
    try {
      const Detector = (window as any).BarcodeDetector;
      if (Detector) {
        await this.conBarcodeDetector(Detector);
      } else {
        await this.conZxing();
      }
    } catch {
      this.avisar('No se pudo abrir la cámara. Revisa el permiso o escribe el código.');
    }
  }

  // Opción 1: API nativa del navegador
  private async conBarcodeDetector(Detector: any): Promise<void> {
    const detector = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = this.video.nativeElement;
    v.srcObject = this.stream;
    await v.play();
    this.avisar('');
    const leer = async () => {
      if (!this.activo) return;
      try {
        const codigos = await detector.detect(v);
        if (codigos.length) return this.listo(codigos[0].rawValue);
      } catch { /* sigue intentando */ }
      requestAnimationFrame(leer);
    };
    leer();
  }

  // Opción 2: ZXing (para Safari y Firefox)
  private async conZxing(): Promise<void> {
    // Se descarga solo cuando hace falta, así la app carga más rápido
    const { BrowserMultiFormatReader } = await import('@zxing/browser');
    const lector = new BrowserMultiFormatReader();
    this.controles = await lector.decodeFromConstraints(
      { video: { facingMode: 'environment' } },
      this.video.nativeElement,
      (resultado) => { if (resultado) this.listo(resultado.getText()); },
    );
    this.avisar('');
  }

  usarManual(): void {
    if (this.manual.trim()) this.listo(this.manual.trim());
  }

  cerrar(): void {
    this.apagar();
    this.ref.close();
  }

  private listo(codigo: string): void {
    if (!this.activo) return;
    this.apagar();
    this.ref.close(codigo);
  }

  private avisar(t: string): void {
    this.estado = t;
    this.cdr.detectChanges();
  }

  private apagar(): void {
    this.activo = false;
    this.controles?.stop();
    this.stream?.getTracks().forEach((t) => t.stop());
  }

  ngOnDestroy(): void {
    this.apagar();
  }
}
