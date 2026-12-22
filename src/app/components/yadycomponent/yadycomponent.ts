import { ChangeDetectorRef, Component, inject, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ModoYady, Yadyservice } from '../../services/yadyservice';
import { Loginservice } from '../../services/loginservice';

interface Mensaje {
  de: 'yo' | 'yady';
  texto: string;
  modo?: ModoYady;
  tema?: string; // para «Otra versión» del aviso
  error?: boolean;
}

interface Atajo { emoji: string; texto: string; modo: ModoYady; pregunta?: string; }

// Yady, la asistente de la casa (igual al Figma). Responde con datos de la app, sin IA.
// vista="panel": panel al costado para la asistenta. vista="pagina": chat a pantalla completa para las chicas.
@Component({
  selector: 'app-yadycomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './yadycomponent.html',
  styleUrl: './yadycomponent.css',
})
export class Yadycomponent implements OnInit {
  @Input() vista: 'panel' | 'pagina' = 'pagina';
  @Output() cerrar = new EventEmitter<void>();
  @ViewChild('lista') lista?: ElementRef<HTMLElement>;

  mensajes: Mensaje[] = [];
  texto: string = '';
  escribiendo: boolean = false;
  private auth = inject(Loginservice);
  readonly gestiona = this.auth.hasAnyRole(['ADMIN', 'DELEGADA']);
  readonly esAdmin = this.auth.hasAnyRole(['ADMIN']);

  // Atajos de abajo (como en Figma)
  readonly atajos: Atajo[] = this.gestiona
    ? [
        { emoji: '📊', texto: 'Resumen', modo: 'RESUMEN' },
        { emoji: '🍲', texto: 'Menú con lo que hay', modo: 'CHAT', pregunta: '¿Qué cocino hoy con lo que hay en la despensa?' },
        { emoji: '📣', texto: 'Redactar aviso', modo: 'AVISO' },
      ]
    : [
        { emoji: '🍳', texto: '¿Qué cocino hoy con lo que hay?', modo: 'CHAT' },
        { emoji: '👩‍🍳', texto: '¿Quién cocina hoy?', modo: 'CHAT' },
        { emoji: '🧽', texto: '¿Cómo limpio el baño?', modo: 'CHAT' },
        { emoji: '🛒', texto: '¿Qué falta comprar?', modo: 'CHAT' },
      ];

  constructor(private yS: Yadyservice, private router: Router, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.mensajes.push({
      de: 'yady',
      texto: this.gestiona
        ? '¡Hola! Soy Yady ✦ Puedo hacerte el resumen de la semana, redactar un aviso o ayudarte con el menú.'
        : '¡Hola! Soy Yady ✦ Pregúntame qué cocinar, a quién le toca o cómo limpiar tu zona.',
    });
  }

  usarAtajo(a: Atajo): void {
    if (a.modo === 'RESUMEN') return this.enviar('Hazme el resumen de la semana', 'RESUMEN');
    if (a.modo === 'AVISO') {
      const tema = this.texto.trim();
      if (!tema) {
        this.mensajes.push({ de: 'yady', texto: '¿Sobre qué es el aviso? Escríbelo abajo (por ejemplo: «visita del sábado») y vuelve a tocar 📣.' });
        this.bajar();
        return;
      }
      this.texto = '';
      return this.enviar(`Redacta un aviso sobre: ${tema}`, 'AVISO', tema);
    }
    this.enviar(a.pregunta ?? a.texto, 'CHAT');
  }

  enviarTexto(): void {
    const t = this.texto.trim();
    if (!t || this.escribiendo) return;
    this.texto = '';
    this.enviar(t, 'CHAT');
  }

  private enviar(pregunta: string, modo: ModoYady, tema?: string): void {
    if (this.escribiendo) return;
    this.mensajes.push({ de: 'yo', texto: pregunta });
    this.escribiendo = true;
    this.bajar();
    this.yS.preguntar(modo, modo === 'AVISO' ? tema : modo === 'CHAT' ? pregunta : '').subscribe({
      next: (r) => this.responder({ de: 'yady', texto: r, modo, tema }),
      error: (err) => this.responder({ de: 'yady', texto: err?.error?.message ?? 'No pude conectarme. Intenta en un ratito.', error: true }),
    });
  }

  private responder(m: Mensaje): void {
    this.escribiendo = false;
    this.mensajes.push(m);
    this.bajar();
  }

  // «Otra versión» del aviso
  otraVersion(m: Mensaje): void {
    if (this.escribiendo) return;
    this.escribiendo = true;
    this.bajar();
    this.yS.preguntar('AVISO', (m.tema ?? '') + ' (dame otra versión distinta)').subscribe({
      next: (r) => this.responder({ de: 'yady', texto: r, modo: 'AVISO', tema: m.tema }),
      error: (err) => this.responder({ de: 'yady', texto: err?.error?.message ?? 'No pude conectarme.', error: true }),
    });
  }

  // «Usar este aviso»: lo lleva al formulario de Avisos, listo para publicar
  usarAviso(m: Mensaje): void {
    const ruta = this.esAdmin ? '/avisos/panel' : '/avisos/insertar';
    this.router.navigate([ruta], { queryParams: { texto: m.texto } });
    this.cerrar.emit();
  }

  // Convierte las viñetas «- » o «* » en líneas
  lineas(t: string): string[] {
    return t.split('\n').map((l) => l.replace(/^\s*[-*•]\s+/, '').replace(/\*\*/g, '')).filter((l) => l.trim());
  }

  private bajar(): void {
    this.cdr.detectChanges();
    const el = this.lista?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }
}
