import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Loginservice } from '../../services/loginservice';

// Landing aprobada (diseno/04_landing/index.html): lo primero que ve quien abre RedBeca.
// Las animaciones son las mismas de la maqueta; aquí se limpian al salir de la página.
@Component({
  selector: 'app-landingcomponent',
  imports: [],
  templateUrl: './landingcomponent.html',
  styleUrl: './landingcomponent.css',
})
export class Landingcomponent implements OnInit, AfterViewInit, OnDestroy {
  private relojes: ReturnType<typeof setInterval>[] = [];
  private quitar: (() => void)[] = [];
  private observadores: (IntersectionObserver | ResizeObserver)[] = [];
  private vivo = true;

  constructor(
    private host: ElementRef<HTMLElement>,
    private router: Router,
    private auth: Loginservice,
  ) {}

  ngOnInit(): void {
    // Si ya inició sesión, va directo a su inicio
    if (this.auth.isAuthenticated()) void this.router.navigateByUrl('/inicio', { replaceUrl: true });
  }

  ingresar(): void {
    void this.router.navigateByUrl('/login');
  }

  // Los enlaces del menú bajan suave a su sección (sin cambiar de página)
  ir(id: string, e?: Event): void {
    e?.preventDefault();
    this.host.nativeElement.querySelector('#' + id)?.scrollIntoView({ behavior: this.quieto() ? 'auto' : 'smooth', block: 'start' });
  }

  // "Solicitar cuenta": lleva a Crear cuenta con el nombre y el correo ya escritos.
  // Se pasan por el estado de la navegación, nunca en la dirección (son datos personales).
  solicitar(e: Event): void {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const dato = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim();
    void this.router.navigateByUrl('/registro', { state: { nombre: dato('nombre'), correo: dato('correo') } });
  }

  private quieto(): boolean {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private escuchar(t: EventTarget, tipo: string, fn: EventListener, op?: AddEventListenerOptions): void {
    t.addEventListener(tipo, fn, op);
    this.quitar.push(() => t.removeEventListener(tipo, fn, op));
  }

  ngAfterViewInit(): void {
    const raiz = this.host.nativeElement;
    const $ = <T extends HTMLElement = HTMLElement>(q: string) => raiz.querySelector(q) as T | null;
    const $$ = <T extends HTMLElement = HTMLElement>(q: string) => [...raiz.querySelectorAll(q)] as T[];
    const Q = this.quieto();

    // Mascota animada: 6 fotogramas por acción
    $$<HTMLImageElement>('.sprite').forEach((img, k) => {
      const n = img.dataset['s'];
      const fr = [1, 2, 3, 4, 5, 6].map((i) => {
        const im = new Image();
        im.src = `img/mascota/fotogramas/${n}${i}.webp`;
        return im.src;
      });
      let i = 0;
      if (!Q) this.relojes.push(setInterval(() => { i = (i + 1) % 6; img.src = fr[i]; }, 220 + k * 9));
    });

    // Aparecen al bajar
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('ve'); io.unobserve(e.target); }
    }), { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }); // aparecen justo antes de llegar, sin huecos vacíos
    this.observadores.push(io);
    $$('.rv, .flip, .sg2, .nucleo').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); });

    // Cifras que cuentan
    $$('.cifra b').forEach((b) => {
      const t = b.textContent ?? '';
      const m = t.match(/\d+/);
      if (!m) return;
      const fin = +m[0];
      const ob = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        ob.disconnect();
        let v = 0;
        const p = setInterval(() => { v++; b.textContent = t.replace(/\d+/, String(v)); if (v >= fin) clearInterval(p); }, Math.max(40, 900 / fin));
        this.relojes.push(p);
      });
      this.observadores.push(ob);
      ob.observe(b);
    });

    // Palabra que rota en el título
    const rot = $('.rot'), rl = $('.rl');
    let wi = 0;
    const ws = rl ? ([...rl.children] as HTMLElement[]) : [];
    const ancho = () => { if (rot && ws[wi]) rot.style.width = ws[wi].scrollWidth + 'px'; };
    ancho();
    this.escuchar(window, 'resize', ancho);
    if (!Q && rl && ws.length) this.relojes.push(setInterval(() => {
      wi++;
      rl.style.transition = '';
      rl.style.transform = `translateY(${-wi * 1.15}em)`;
      ancho();
      if (wi === ws.length - 1) setTimeout(() => { rl.style.transition = 'none'; wi = 0; rl.style.transform = 'translateY(0)'; }, 650);
    }, 2400));

    // Red de estrellas que reacciona al mouse
    const h = $('.hero'), cv = $<HTMLCanvasElement>('canvas.red');
    const cx = cv?.getContext('2d');
    let W = 0, H = 0, ms = { x: -999, y: -999 };
    const pts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0006, vy: (Math.random() - 0.5) * 0.0006 }));
    const tam = () => { if (cv && h) { W = cv.width = h.clientWidth; H = cv.height = h.clientHeight; } };
    tam();
    this.escuchar(window, 'resize', tam);
    if (h) {
      this.escuchar(h, 'mousemove', (e) => { const r = h.getBoundingClientRect(); const m = e as MouseEvent; ms = { x: m.clientX - r.left, y: m.clientY - r.top }; });
      this.escuchar(h, 'mouseleave', () => (ms = { x: -999, y: -999 }));
    }
    const dib = () => {
      if (!cx || !this.vivo) return;
      cx.clearRect(0, 0, W, H);
      const P = pts.map((p) => {
        p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1;
        let x = p.x * W, y = p.y * H;
        const dx = x - ms.x, dy = y - ms.y, d = Math.hypot(dx, dy);
        if (d < 140) { x += (dx / d) * (140 - d) * 0.35; y += (dy / d) * (140 - d) * 0.35; }
        return { x, y };
      });
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
          if (d < 120) { cx.strokeStyle = `rgba(203,162,234,${(1 - d / 120) * 0.25})`; cx.beginPath(); cx.moveTo(P[i].x, P[i].y); cx.lineTo(P[j].x, P[j].y); cx.stroke(); }
        }
        const dm = Math.hypot(P[i].x - ms.x, P[i].y - ms.y);
        if (dm < 200) { cx.strokeStyle = `rgba(242,195,139,${(1 - dm / 200) * 0.5})`; cx.beginPath(); cx.moveTo(P[i].x, P[i].y); cx.lineTo(ms.x, ms.y); cx.stroke(); }
        cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.arc(P[i].x, P[i].y, 1.6, 0, 7); cx.fill();
      }
      if (!Q) requestAnimationFrame(dib);
    };
    dib();

    // Parallax, barra de progreso y línea de pasos
    const pr = $('.prog'), ht = $('.htxt'), hm = $('.hmasc'), pa = $('.pasos'), ln = $('.linea'), ps = $$('.paso');
    const sc = () => {
      const y = scrollY, dh = document.documentElement.scrollHeight - innerHeight;
      if (pr) pr.style.transform = `scaleX(${dh > 0 ? y / dh : 0})`;
      if (!Q && h && y < innerHeight * 1.2) {
        h.style.backgroundPositionY = `calc(50% + ${y * 0.4}px)`;
        if (ht) { ht.style.transform = `translateY(${y * 0.18}px)`; ht.style.opacity = String(Math.max(0, 1 - y / 650)); }
        if (hm) hm.style.transform = `translateY(${y * -0.12}px) scale(${1 + y * 0.0002})`;
      }
      if (pa && ln) {
        const r = pa.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.35)));
        ln.style.setProperty('--p', String(p));
        ps.forEach((e, i) => e.classList.toggle('act', p > i / 3 + 0.08));
      }
    };
    this.escuchar(window, 'scroll', () => requestAnimationFrame(sc), { passive: true });
    sc();

    // Linterna en las tarjetas de módulos
    const bt = $('.bento');
    if (bt) this.escuchar(bt, 'mousemove', (ev) => {
      const e = ev as MouseEvent;
      bt.querySelectorAll<HTMLElement>('.tarea').forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); });
    });

    // Botones magnéticos
    if (!Q) this.escuchar(window, 'mousemove', (ev) => {
      const e = ev as MouseEvent;
      $$('.b1').forEach((b) => {
        const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
        b.style.setProperty('--mx', d < 130 ? dx * 0.28 + 'px' : '0px');
        b.style.setProperty('--my', d < 130 ? dy * 0.38 + 'px' : '0px');
      });
    });

    // Pestañas de roles (pasan solas hasta que la persona toca una)
    const tb = $$('.tb button'), tp = $$('.tp'), ind = $('.tb .ind'), barra = $('.tb');
    let ti = 0, auto = !Q;
    const mover = () => { const b = tb[ti]; if (b && ind) { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; } };
    const irRol = (i: number) => {
      if (i === ti || !tp[i]) return;
      const v = tp[ti];
      v.classList.add('sale'); v.classList.remove('on');
      setTimeout(() => v.classList.remove('sale'), 600);
      ti = i;
      tp[i].classList.add('on');
      tb.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      mover();
    };
    tb.forEach((b, i) => this.escuchar(b, 'click', () => { auto = false; irRol(i); }));
    if (barra) {
      this.escuchar(barra, 'keydown', (ev) => {
        const e = ev as KeyboardEvent;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { auto = false; const n = (ti + (e.key === 'ArrowRight' ? 1 : tb.length - 1)) % tb.length; irRol(n); tb[n].focus(); }
      });
      const ro = new ResizeObserver(mover);
      ro.observe(barra);
      this.observadores.push(ro);
    }
    this.escuchar(window, 'resize', mover);
    void document.fonts.ready.then(() => { mover(); ancho(); });
    mover();
    this.relojes.push(setInterval(() => { if (auto) irRol((ti + 1) % tb.length); }, 5500));

    // Tarjetas "antes / con RedBeca" que se voltean
    $$('.flip').forEach((f) => this.escuchar(f, 'click', () => f.classList.toggle('on')));

    // Órbita de la sección de seguridad
    const o = $('.orbita');
    if (o) {
      const ts = [...o.querySelectorAll<HTMLElement>('.sg2.o')];
      let a = Math.PI / 4, pausa = false, last = performance.now();
      ts.forEach((t) => { this.escuchar(t, 'mouseenter', () => (pausa = true)); this.escuchar(t, 'mouseleave', () => (pausa = false)); });
      const pos = () => {
        if (innerWidth <= 640) return;
        const Wo = o.clientWidth, rx = Math.min(400, (Wo - 230) / 2), ry = Math.min(210, rx * 0.55);
        ts.forEach((t, i) => {
          const th = a + (i * Math.PI) / 2, x = Math.cos(th) * rx, y = Math.sin(th) * ry, p = (Math.sin(th) + 1) / 2;
          t.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${0.82 + 0.2 * p})`;
          t.style.zIndex = y > 0 ? '10' : '1';
          t.style.opacity = String(0.55 + 0.45 * p);
        });
      };
      const paso = (n: number) => { if (!this.vivo) return; const dt = n - last; last = n; if (!pausa && !Q) a += dt * 0.00018; pos(); requestAnimationFrame(paso); };
      pos();
      requestAnimationFrame(paso);
    }

    // Menú hamburguesa (celular)
    const hb = $('.hamb'), ul = $('nav ul');
    if (hb && ul) {
      const icono = hb.querySelector('.mi');
      this.escuchar(hb, 'click', () => { const ab = ul.classList.toggle('abierto'); hb.setAttribute('aria-expanded', String(ab)); if (icono) icono.textContent = ab ? 'close' : 'menu'; });
      ul.querySelectorAll('a').forEach((x) => this.escuchar(x, 'click', () => { ul.classList.remove('abierto'); hb.setAttribute('aria-expanded', 'false'); if (icono) icono.textContent = 'menu'; }));
    }
  }

  ngOnDestroy(): void {
    this.vivo = false;
    this.relojes.forEach(clearInterval);
    this.quitar.forEach((f) => f());
    this.observadores.forEach((o) => o.disconnect());
  }
}
