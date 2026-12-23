// «¿Qué cocino?»: ordena los platos del recetario según lo que hay en la cocina.
// Todo se calcula en el navegador con los datos de RedBeca: sin IA externa ni claves.

export interface PlatoPosible {
  idPlato: number;
  nombre: string;
  tipoProteina: string;
  tengo: string[];
  faltan: string[];
  porcentaje: number; // 0 a 100
  ultimaVez: string | null; // AAAA-MM-DD en que salió en el menú
}

export interface DatosQueCocino {
  platos: { idPlato: number | null; nombre: string; tipoProteina: string; activo: boolean }[];
  versiones: { idVersion: number | null; idPlato: number | null; estado: string }[];
  ingredientes: { idVersion: number | null; idProducto: number | null; nombreProducto: string | null }[];
  enMenus: { idPlato: number | null; fecha: string }[];
}

// Productos «de despensa» que casi siempre hay: no cuentan como faltantes
const BASICOS = ['sal', 'agua', 'aceite', 'azúcar', 'azucar', 'ajo', 'pimienta', 'comino', 'ajinomoto', 'sillao', 'vinagre'];
export function esBasico(nombre: string): boolean {
  const n = nombre.toLowerCase();
  return BASICOS.some((b) => n === b || n.startsWith(b + ' '));
}

export function platosPosibles(d: DatosQueCocino, hay: Set<number>): PlatoPosible[] {
  const vigente = new Map<number, number>();
  for (const v of d.versiones) if (v.estado === 'VIGENTE' && v.idPlato != null && v.idVersion != null) vigente.set(v.idPlato, v.idVersion);
  const porVersion = new Map<number, { id: number; nombre: string }[]>();
  for (const i of d.ingredientes) {
    if (i.idVersion == null || i.idProducto == null) continue;
    const l = porVersion.get(i.idVersion) ?? [];
    if (!l.some((x) => x.id === i.idProducto)) l.push({ id: i.idProducto, nombre: i.nombreProducto ?? '' });
    porVersion.set(i.idVersion, l);
  }
  const ultima = new Map<number, string>();
  for (const m of d.enMenus) {
    if (m.idPlato == null) continue;
    const f = m.fecha.slice(0, 10);
    if (!ultima.has(m.idPlato) || ultima.get(m.idPlato)! < f) ultima.set(m.idPlato, f);
  }
  const lista: PlatoPosible[] = [];
  for (const p of d.platos) {
    if (!p.activo || p.idPlato == null) continue;
    const ver = vigente.get(p.idPlato);
    const ings = ver != null ? porVersion.get(ver) ?? [] : [];
    const cuentan = ings.filter((i) => !esBasico(i.nombre));
    if (!cuentan.length) continue;
    const tengo = cuentan.filter((i) => hay.has(i.id)).map((i) => i.nombre);
    const faltan = cuentan.filter((i) => !hay.has(i.id)).map((i) => i.nombre);
    lista.push({ idPlato: p.idPlato, nombre: p.nombre, tipoProteina: p.tipoProteina, tengo, faltan, porcentaje: Math.round((tengo.length / cuentan.length) * 100), ultimaVez: ultima.get(p.idPlato) ?? null });
  }
  // Primero los que tienen más ingredientes; si empatan, los que hace más tiempo no se cocinan
  return lista.sort((a, b) => b.porcentaje - a.porcentaje || a.faltan.length - b.faltan.length || (a.ultimaVez ?? '').localeCompare(b.ultimaVez ?? '') || a.nombre.localeCompare(b.nombre));
}

// «hace 5 días», «nunca en el menú»
export function haceCuanto(fecha: string | null, hoy: string): string {
  if (!fecha) return 'Aún no salió en el menú';
  const dias = Math.round((Date.parse(hoy + 'T00:00:00') - Date.parse(fecha + 'T00:00:00')) / 86400000);
  if (dias < 0) return 'Ya está en un menú que viene';
  if (dias === 0) return 'Salió hoy en el menú';
  if (dias === 1) return 'Se cocinó ayer';
  return `Se cocinó hace ${dias} días`;
}
