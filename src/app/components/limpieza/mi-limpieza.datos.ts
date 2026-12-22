import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { Usersservice } from '../../services/usersservice';
import { Turnosservice } from '../../services/turnosservice';
import { Entregasservice } from '../../services/entregasservice';
import { Zonasservice } from '../../services/zonasservice';
import { Grupozonaservice } from '../../services/grupozonaservice';
import { Grupolimpiezaservice } from '../../services/grupolimpiezaservice';
import { Excepcionservice } from '../../services/excepcionservice';
import { Itemsrevisionservice } from '../../services/itemsrevisionservice';
import { UsersListDTO } from '../../models/UsersListDTO';
import { TurnoDTO } from '../../models/TurnoDTO';
import { EntregaDTO } from '../../models/EntregaDTO';
import { ZonaDTO } from '../../models/ZonaDTO';
import { GrupoZonaDTO } from '../../models/GrupoZonaDTO';
import { GrupoLimpiezaDTO } from '../../models/GrupoLimpiezaDTO';
import { ExcepcionTurnoDTO } from '../../models/ExcepcionTurnoDTO';
import { ItemRevisionDTO } from '../../models/ItemRevisionDTO';
import { Roleservice } from '../../services/roleservice';
import { RoleListDTO } from '../../models/RoleListDTO';
import { conRoles, yoDe } from '../usuarioscomponent/usuarias-util';
import { sumarMes, mesISO } from './limpieza-util';

// Todo lo que necesitan las pantallas de la usuaria (Mis turnos, Mi limpieza, Revisar entrega, Mi historial)
export interface DatosLimpieza {
  yo: UsersListDTO | undefined;
  usuarias: UsersListDTO[];
  turnos: TurnoDTO[];        // todos (para saber de quién es cada entrega y quién recibe la zona)
  entregas: EntregaDTO[];
  zonas: ZonaDTO[];
  gz: GrupoZonaDTO[];
  grupos: GrupoLimpiezaDTO[];
  cambios: ExcepcionTurnoDTO[];
  items: ItemRevisionDTO[];
}

@Injectable({ providedIn: 'root' })
export class Milimpiezadatos {
  private readonly uS = inject(Usersservice);
  private readonly tS = inject(Turnosservice);
  private readonly eS = inject(Entregasservice);
  private readonly zS = inject(Zonasservice);
  private readonly gzS = inject(Grupozonaservice);
  private readonly gS = inject(Grupolimpiezaservice);
  private readonly xS = inject(Excepcionservice);
  private readonly iS = inject(Itemsrevisionservice);
  private readonly roS = inject(Roleservice);

  cargar(): Observable<DatosLimpieza> {
    return forkJoin({
      usuarias: this.uS.list(),
      roles: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))),
      turnos: this.tS.list().pipe(catchError(() => of([] as TurnoDTO[]))),
      entregas: this.eS.list().pipe(catchError(() => of([] as EntregaDTO[]))),
      zonas: this.zS.list().pipe(catchError(() => of([] as ZonaDTO[]))),
      gz: this.gzS.list().pipe(catchError(() => of([] as GrupoZonaDTO[]))),
      grupos: this.gS.list().pipe(catchError(() => of([] as GrupoLimpiezaDTO[]))),
      cambios: this.xS.list().pipe(catchError(() => of([] as ExcepcionTurnoDTO[]))),
      items: this.iS.list().pipe(catchError(() => of([] as ItemRevisionDTO[]))),
    }).pipe(map(({ roles, ...r }) => {
      const usuarias = conRoles(r.usuarias, roles);
      return { ...r, usuarias, yo: yoDe(usuarias) };
    }));
  }
}

// Zonas de un turno: su zona, o todas las de su grupo
export function zonasDeTurno(t: TurnoDTO | null | undefined, d: DatosLimpieza): ZonaDTO[] {
  if (!t) return [];
  if (t.idZona) return d.zonas.filter((z) => z.idZona === t.idZona);
  if (t.idGrupoLimpieza) {
    const ids = d.gz.filter((x) => x.idGrupo === t.idGrupoLimpieza).map((x) => x.idZona);
    return d.zonas.filter((z) => ids.includes(z.idZona));
  }
  return [];
}

// Quién revisa: la compañera que recibe la zona el mes siguiente (así cada una cuida lo que va a recibir).
// 1) si la rotación del mes siguiente ya existe, quien tenga ese mismo grupo;
// 2) si no, quien tiene hoy el grupo anterior (la rotación mueve a cada una al grupo siguiente).
export function receptoraDe(t: TurnoDTO, d: DatosLimpieza): UsersListDTO | undefined {
  const mes = t.fechaProgramada.slice(0, 7);
  const sig = sumarMes(mes, 1);
  const otras = (x: TurnoDTO) => x.tipoActividad === 'LIMPIEZA' && x.idUsuario !== t.idUsuario;
  let id: number | null = null;
  const enSig = d.turnos.find((x) => otras(x) && x.fechaProgramada.startsWith(sig)
    && ((t.idGrupoLimpieza && x.idGrupoLimpieza === t.idGrupoLimpieza) || (!t.idGrupoLimpieza && t.idZona && x.idZona === t.idZona)));
  if (enSig) id = enSig.idUsuario;
  if (!id && t.idGrupoLimpieza) {
    const delMes = d.turnos.filter((x) => otras(x) && x.fechaProgramada.startsWith(mes) && x.idGrupoLimpieza);
    const ids = [...new Set(delMes.map((x) => x.idGrupoLimpieza!))].concat(t.idGrupoLimpieza).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
    const i = ids.indexOf(t.idGrupoLimpieza);
    const anterior = ids[(i - 1 + ids.length) % ids.length];
    id = delMes.find((x) => x.idGrupoLimpieza === anterior)?.idUsuario ?? null;
  }
  const u = d.usuarias.find((x) => x.id === id && x.enabled);
  return u;
}

export function misTurnos(d: DatosLimpieza): TurnoDTO[] {
  const yo = d.yo?.id;
  // También los que me pasaron por un cambio aprobado que aún no se aplicó
  const reemplazos = d.cambios.filter((c) => c.estado === 'APROBADA' && c.idSustituta === yo).map((c) => c.idTurno);
  return d.turnos.filter((t) => t.idUsuario === yo || reemplazos.includes(t.idTurno));
}

export const mesActual = () => mesISO();
