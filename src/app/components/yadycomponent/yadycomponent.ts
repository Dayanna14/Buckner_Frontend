import { ChangeDetectorRef, Component, inject, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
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
export class Yadycomponent implements OnInit, OnDestroy {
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
        { emoji: '🗓️', texto: '¿A quién le toca esta semana?', modo: 'CHAT' },
        { emoji: '🧽', texto: '¿Cómo limpio el baño?', modo: 'CHAT' },
        { emoji: '🛒', texto: '¿Qué falta comprar?', modo: 'CHAT' },
      ];

  // ===== Voz (la trae el navegador: no usa cuentas, claves ni servidores nuestros) =====
  // Preguntar hablando (Chrome en Android y laptop, Safari en iPhone) y escuchar la respuesta.
  private readonly Reconocedor: any = typeof window !== 'undefined' ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) : null;
  readonly puedeEscuchar = !!this.Reconocedor;
  readonly puedeLeer = typeof window !== 'undefined' && 'speechSynthesis' in window;
  escuchando = false;
  leyendo: Mensaje | null = null;
  private reconocedor: any = null;

  constructor(private yS: Yadyservice, private router: Router, private cdr: ChangeDetectorRef) {}

  dictar(): void {
    if (this.escuchando) { this.reconocedor?.stop(); return; }
    const r = new this.Reconocedor();
    r.lang = 'es-PE';
    r.interimResults = true;
    r.maxAlternatives = 1;
    let final = '';
    r.onresult = (e: any) => {
      let parcial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript;
        else parcial += e.results[i][0].transcript;
      }
      this.texto = (final + parcial).trim();
      this.cdr.detectChanges();
    };
    r.onerror = (e: any) => {
      this.escuchando = false;
      if (e?.error === 'not-allowed') this.mensajes.push({ de: 'yady', texto: 'Para hablarme, permite el micrófono en tu navegador 🎤', error: true });
      this.bajar();
    };
    r.onend = () => {
      this.escuchando = false;
      this.reconocedor = null;
      if (this.texto.trim()) this.enviarTexto();
      else this.cdr.detectChanges();
    };
    this.reconocedor = r;
    this.escuchando = true;
    this.texto = '';
    this.cdr.detectChanges();
    r.start();
  }

  leer(m: Mensaje): void {
    const voz = window.speechSynthesis;
    voz.cancel();
    if (this.leyendo === m) { this.leyendo = null; return; }
    const texto = this.lineas(m.texto).join('. ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}✦]/gu, '');
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-PE';
    const es = voz.getVoices().find((v) => v.lang?.toLowerCase().startsWith('es'));
    if (es) u.voice = es;
    u.rate = 1;
    u.onend = () => { this.leyendo = null; this.cdr.detectChanges(); };
    this.leyendo = m;
    voz.speak(u);
  }

  ngOnDestroy(): void {
    this.reconocedor?.abort?.();
    if (this.puedeLeer) window.speechSynthesis.cancel();
  }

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
