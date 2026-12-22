import { Opcion } from '../crudcomponent/crudcomponent';
import { aISO, deISO } from '../limpieza/limpieza-util';
import { ProductoDTO } from '../../models/ProductoDTO';
import { ProductoRestriccionDTO } from '../../models/ProductoRestriccionDTO';
import { RestriccionAlimentariaDTO } from '../../models/RestriccionAlimentariaDTO';
import { IngredienteDTO } from '../../models/IngredienteDTO';
import { AtencionRestriccionDTO } from '../../models/AtencionRestriccionDTO';
import { PlatoDelMenuDTO } from '../../models/PlatoDelMenuDTO';
import { UsersListDTO } from '../../models/UsersListDTO';

// Ayudas que comparten las pantallas de los bloques 4 (despensa) y 5 (menú y cocina)

const op = (l: string[]): Opcion[] => l.map((v) => ({ valor: v, texto: v }));

export const CATEGORIAS_PRODUCTO = ['Abarrotes', 'Lácteos', 'Carnes', 'Verduras', 'Frutas', 'Panadería', 'Bebidas', 'Limpieza', 'Aseo personal', 'Otros'];
export const UNIDADES = ['kg', 'g', 'L', 'ml', 'unidad', 'lata', 'paquete', 'bolsa', 'botella', 'atado', 'docena', 'sobre'];
export const PROTEINAS = ['Pollo', 'Carne', 'Pescado', 'Cerdo', 'Huevo', 'Menestra', 'Sin carne'];
export const OPC_CATEGORIAS = op(CATEGORIAS_PRODUCTO);
export const OPC_PROTEINAS = op(PROTEINAS);

export interface TipoVisual { valor: string; texto: string; icono: string; clase: string }

// Movimientos de inventario (el backend solo acepta estos tres)
export const TIPOS_MOVIMIENTO: TipoVisual[] = [
  { valor: 'INGRESO', texto: 'INGRESO', icono: 'south_west', clase: 't-ok' },
  { valor: 'SALIDA', texto: 'SALIDA', icono: 'north_east', clase: 't-dur' },
  { valor: 'AJUSTE', texto: 'AJUSTE', icono: 'tune', clase: 't-rev' },
];
// Reportes de despensa que mandan las usuarias
export const TIPOS_REPORTE: TipoVisual[] = [
  { valor: 'AGOTADO', texto: 'AGOTADO', icono: 'remove_shopping_cart', clase: 't-mal' },
  { valor: 'POR_AGOTARSE', texto: 'POR AGOTARSE', icono: 'hourglass_bottom', clase: 't-pen' },
  { valor: 'REPOSICION', texto: 'REPOSICIÓN', icono: 'add_shopping_cart', clase: 't-pro' },
  { valor: 'DAÑADO', texto: 'DAÑADO', icono: 'heart_broken', clase: 't-rev' },
];
export const tipoMov = (v: string) => TIPOS_MOVIMIENTO.find((t) => t.valor === v) ?? TIPOS_MOVIMIENTO[0];
export const tipoRep = (v: string) => TIPOS_REPORTE.find((t) => t.valor === v) ?? { valor: v, texto: v, icono: 'inventory_2', clase: 't-rev' };

// Estados del menú semanal (PROPUESTO = "Enviado" a aprobación)
export const ESTADOS_MENU: Opcion[] = [
  { valor: 'BORRADOR', texto: 'Borrador' },
  { valor: 'PROPUESTO', texto: 'Enviado' },
  { valor: 'APROBADO', texto: 'Aprobado' },
  { valor: 'PUBLICADO', texto: 'Publicado' },
];
export function textoMenu(e: string | null | undefined): string {
  return ESTADOS_MENU.find((x) => x.valor === e)?.texto ?? e ?? '—';
}
export function chipMenu(e: string | null | undefined): string {
  return e === 'PUBLICADO' ? 't-ok' : e === 'APROBADO' ? 't-pro' : e === 'PROPUESTO' ? 't-pen' : 't-rev';
}
export const pasoMenu = (e: string | null | undefined) => Math.max(0, ['BORRADOR', 'PROPUESTO', 'APROBADO', 'PUBLICADO'].indexOf(e ?? 'BORRADOR'));

// ===== Números y stock =====
export function num(v: number | null | undefined): string {
  if (v == null || isNaN(Number(v))) return '—';
  return Number(v).toLocaleString('es-PE', { maximumFractionDigits: 2 });
}
export function cant(v: number | null | undefined, unidad: string | null | undefined): string {
  return v == null ? '—' : `${num(v)} ${unidad ?? ''}`.trim();
}
// Por agotarse: llegó a su mínimo; si no tiene mínimo, le quedan 3 días o menos según su consumo diario
export function porAgotarse(p: ProductoDTO): boolean {
  const s = Number(p.stockEstimado ?? 0);
  if (p.stockMinimo != null) return s <= Number(p.stockMinimo);
  if (p.consumoDiario) return s / Number(p.consumoDiario) <= 3;
  return s <= 0;
}
export function iconoCategoria(c: string | null | undefined): string {
  const n = (c ?? '').toLowerCase();
  if (n.includes('lác') || n.includes('lac')) return 'water_drop';
  if (n.includes('carne')) return 'set_meal';
  if (n.includes('verd') || n.includes('fruta')) return 'eco';
  if (n.includes('pan')) return 'bakery_dining';
  if (n.includes('bebi')) return 'local_drink';
  if (n.includes('limp')) return 'sanitizer';
  if (n.includes('aseo')) return 'soap';
  return 'grain';
}
export function iconoProteina(p: string | null | undefined): string {
  const n = (p ?? '').toLowerCase();
  if (n.includes('pesc')) return 'set_meal';
  if (n.includes('huevo')) return 'egg';
  if (n.includes('sin') || n.includes('menest')) return 'eco';
  if (n.includes('pollo')) return 'lunch_dining';
  return 'restaurant';
}

// ===== Semanas (lunes a domingo) =====
export function lunesDe(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return aISO(x);
}
export function sumarDias(iso: string, n: number): string {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}
export const diasDeSemana = (lunes: string) => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const diaCorto = (iso: string) => `${DIAS[deISO(iso).getDay()]} ${deISO(iso).getDate()}`;
export function diaLargo(iso: string): string {
  return deISO(iso).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
}
export function semanaTexto(ini: string, fin: string): string {
  const a = deISO(ini), b = deISO(fin);
  const mesDe = (d: Date) => d.toLocaleDateString('es-PE', { month: 'long' }).toLowerCase();
  const mesB = mesDe(b);
  if (a.getMonth() === b.getMonth()) return `del ${a.getDate()} al ${b.getDate()} de ${mesB}`;
  return `del ${a.getDate()} de ${mesDe(a)} al ${b.getDate()} de ${mesB}`;
}

// ===== Restricciones alimentarias =====
// En la base cada restricción es de UNA usuaria ("Sin lactosa" de Ana, "Sin lactosa" de Rosa…).
// En pantalla se agrupan por descripción: "Sin lactosa · 2 usuarias".
export interface GrupoRestriccion { clave: string; descripcion: string; ids: number[]; usuarias: number[] }
export const claveRestriccion = (d: string) => d.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function agrupar(rs: RestriccionAlimentariaDTO[]): GrupoRestriccion[] {
  const m = new Map<string, GrupoRestriccion>();
  for (const r of rs) {
    const k = claveRestriccion(r.descripcion);
    const g = m.get(k) ?? { clave: k, descripcion: r.descripcion.trim(), ids: [], usuarias: [] };
    g.ids.push(r.idRestriccion);
    if (!g.usuarias.includes(r.idUsuario)) g.usuarias.push(r.idUsuario);
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => a.descripcion.localeCompare(b.descripcion));
}
export const usuariasTexto = (n: number) => `${n} usuaria${n === 1 ? '' : 's'}`;

// Calcula, igual que el backend, qué restricciones chocan con un plato del menú y cuáles faltan atender
export class Choques {
  private vigentes: RestriccionAlimentariaDTO[];
  constructor(
    restricciones: RestriccionAlimentariaDTO[],
    private prodRes: ProductoRestriccionDTO[],
    private ingredientes: IngredienteDTO[],
    private atenciones: AtencionRestriccionDTO[],
    usuarias: UsersListDTO[],
  ) {
    const habilitadas = new Set(usuarias.filter((u) => u.enabled).map((u) => u.id));
    this.vigentes = restricciones.filter((r) => r.activa !== false && habilitadas.has(r.idUsuario));
  }
  // Restricciones (de usuarias habilitadas) que no pueden comer algún ingrediente de esa versión de receta
  deVersion(idVersion: number | null | undefined): RestriccionAlimentariaDTO[] {
    if (!idVersion) return [];
    const productos = new Set(this.ingredientes.filter((i) => i.idVersion === idVersion).map((i) => i.idProducto));
    const ids = new Set(this.prodRes.filter((pr) => productos.has(pr.idProducto)).map((pr) => pr.idRestriccion));
    return this.vigentes.filter((r) => ids.has(r.idRestriccion));
  }
  atencionesDe(pm: PlatoDelMenuDTO): AtencionRestriccionDTO[] {
    return this.atenciones.filter((a) => a.idPlatoMenu === pm.idPlatoMenu);
  }
  pendientes(pm: PlatoDelMenuDTO): RestriccionAlimentariaDTO[] {
    const hechas = new Set(this.atencionesDe(pm).map((a) => a.idRestriccion));
    return this.deVersion(pm.idVersion).filter((r) => !hechas.has(r.idRestriccion));
  }
  atendidas(pm: PlatoDelMenuDTO): RestriccionAlimentariaDTO[] {
    const hechas = new Set(this.atencionesDe(pm).map((a) => a.idRestriccion));
    return this.deVersion(pm.idVersion).filter((r) => hechas.has(r.idRestriccion));
  }
  // Restricciones de un producto (para las etiquetas de la receta y del catálogo)
  static deProducto(idProducto: number | null, prodRes: ProductoRestriccionDTO[], restricciones: RestriccionAlimentariaDTO[]): GrupoRestriccion[] {
    const ids = new Set(prodRes.filter((pr) => pr.idProducto === idProducto).map((pr) => pr.idRestriccion));
    return agrupar(restricciones.filter((r) => ids.has(r.idRestriccion)));
  }
}

// "17 dic" (o "hoy")
export function diaMes(v: string | null | undefined): string {
  if (!v) return '—';
  const iso = String(v).slice(0, 10);
  if (iso === aISO(new Date())) return 'hoy';
  return deISO(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
}

// Un reporte queda resuelto cuando llega un INGRESO de ese producto otro día, o el mismo día si se registró
// desde el reporte (el reporte solo guarda la fecha, sin hora)
export function reporteResuelto(r: { idProducto: number | null; fecha: string }, movs: { idProducto: number | null; tipo: string; fecha: string | null; observacion: string | null }[]): boolean {
  return movs.some((m) => {
    if (m.idProducto !== r.idProducto || m.tipo !== 'INGRESO') return false;
    const dia = (m.fecha ?? '').slice(0, 10);
    return dia > r.fecha || (dia === r.fecha && /reporte/i.test(m.observacion ?? ''));
  });
}
