import { Component, Input, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Loginservice } from '../../services/loginservice';

interface Escena {
  imagen: string;
  titulo: string;
  texto: string;
  capas?: Capas; // escena animada por partes (como un títere)
}

// Partes recortadas de la ilustración para animarlas por separado.
// Las posiciones van en % de la imagen original (432 x 768)
interface Capas {
  base: string; // la ilustración sin las piezas que se mueven
  piezas: Pieza[];
  efectos?: Efecto[];
  viento?: string[]; // zonas del pelo que ondean (polígonos para clip-path)
}

interface Pieza {
  src: string;
  left: number;
  top: number;
  width: number;
  anim: 'rebotar' | 'saludar' | 'saltar';
}

interface Efecto {
  tipo: 'polvo' | 'vapor' | 'luz';
  left: number;
  top: number;
  width: number;
  height: number;
}

// Bienvenida animada de RedBeca (frames "00 Bienvenida" del Figma)
@Component({
  selector: 'app-bienvenidacomponent',
  imports: [],
  templateUrl: './bienvenidacomponent.html',
  styleUrl: './bienvenidacomponent.css',
})
export class Bienvenidacomponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly auth = inject(Loginservice);

  readonly escenas: Escena[] = [
    {
      imagen: 'img/bienvenida/1-limpiamos.webp',
      titulo: 'Limpiamos juntas',
      texto: 'Cada una cuida su área del mes y la entrega lista a la siguiente.',
      capas: {
        base: 'img/bienvenida/capas/1-base.webp',
        piezas: [{ src: 'img/bienvenida/capas/1-estrella.webp', left: 10.4, top: 26.7, width: 23.1, anim: 'rebotar' }],
        efectos: [{ tipo: 'polvo', left: 3, top: 73, width: 40, height: 13 }],
        viento: ['polygon(53% 19.5%, 79% 19.5%, 79% 34%, 53% 34%)'],
      },
    },
    {
      imagen: 'img/bienvenida/2-cocinamos.webp',
      titulo: 'Cocinamos rico',
      texto: 'El menú de la semana ya sabe quién cocina cada día.',
      capas: {
        base: 'img/bienvenida/capas/2-base.webp',
        piezas: [
          { src: 'img/bienvenida/capas/2-estrella.webp', left: 66.7, top: 12.8, width: 20.8, anim: 'rebotar' },
        ],
        efectos: [
          { tipo: 'vapor', left: 14, top: 21, width: 14, height: 12 },
          { tipo: 'vapor', left: 74, top: 26, width: 14, height: 10 },
        ],
      },
    },
    {
      imagen: 'img/bienvenida/3-compramos.webp',
      titulo: 'Compramos lo justo',
      texto: 'La lista sale sola con lo que falta en la despensa.',
      capas: {
        base: 'img/bienvenida/capas/3-base.webp',
        piezas: [{ src: 'img/bienvenida/capas/3-estrella.webp', left: 70.1, top: 14.6, width: 19, anim: 'rebotar' }],
        viento: ['polygon(16% 19.5%, 35% 19.5%, 35% 39%, 16% 39%)'],
      },
    },
    {
      imagen: 'img/bienvenida/4-aportamos.webp',
      titulo: 'Cada una aporta',
      texto: 'Sacar la basura a las 8 p. m. también es parte del equipo.',
      capas: {
        base: 'img/bienvenida/capas/4-base.webp',
        piezas: [{ src: 'img/bienvenida/capas/4-estrella.webp', left: 12.7, top: 20.2, width: 22, anim: 'rebotar' }],
        efectos: [
          { tipo: 'luz', left: 63, top: 5, width: 12, height: 7 },
          { tipo: 'luz', left: 82, top: 11, width: 9, height: 11 },
        ],
      },
    },
    {
      imagen: 'img/bienvenida/5-bienvenida.webp',
      titulo: 'Bienvenida a casa',
      texto: 'Aquí todas aportamos y todas brillamos.',
      capas: {
        base: 'img/bienvenida/capas/5-base.webp',
        piezas: [
          { src: 'img/bienvenida/capas/5-mano.webp', left: 19.9, top: 14.58, width: 13.89, anim: 'saludar' },
          { src: 'img/bienvenida/capas/5-estrella.webp', left: 66.67, top: 8.07, width: 22.45, anim: 'rebotar' },
        ],
        viento: [
          'polygon(18.5% 30%, 37% 30%, 37% 43%, 18.5% 43%)',
          'polygon(62.5% 19.5%, 81% 19.5%, 81% 43%, 62.5% 43%)',
        ],
      },
    },
  ];

  // Partículas de cada efecto (polvo y vapor)
  readonly particulas = [0, 1, 2, 3, 4, 5];

  // Brillos que titilan encima de la ilustración (posición y retraso de cada uno)
  readonly brillos = Array.from({ length: 14 }, (_, i) => ({
    top: (i * 37) % 70 + 4,
    left: (i * 53) % 92 + 4,
    retraso: (i % 7) * 0.4,
  }));

  readonly actual = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;

  // true: se muestra dentro del login en computadora (sin botón Empezar)
  @Input() panel = false;

  ngOnInit(): void {
    if (!this.panel) {
      // Si ya inició sesión, va directo a su inicio
      if (this.auth.isAuthenticated()) {
        void this.router.navigateByUrl('/inicio');
        return;
      }
      // En computadora la bienvenida va junto al login, en la misma pantalla
      if (window.matchMedia('(min-width: 900px)').matches) {
        void this.router.navigateByUrl('/login', { replaceUrl: true });
        return;
      }
    }
    // Siempre empieza en la primera escena y pasan solas, una tras otra (al final vuelve a la primera)
    this.iniciar();
  }

  private iniciar(): void {
    this.detener();
    this.timer = setInterval(() => {
      this.actual.update((i) => (i + 1) % this.escenas.length);
    }, 3600);
  }

  // Al tocar un puntito va a esa escena y sigue pasando sola desde ahí
  irA(i: number): void {
    this.actual.set(i);
    this.iniciar();
  }

  empezar(): void {
    localStorage.setItem('rb-bienvenida-vista', 'si');
    void this.router.navigateByUrl('/login');
  }

  private detener(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  ngOnDestroy(): void {
    this.detener();
  }
}
