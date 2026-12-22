import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { Menussemanalesservice } from '../../services/menussemanalesservice';
import { Platosdelmenuservice } from '../../services/platosdelmenuservice';
import { Platosservice } from '../../services/platosservice';
import { Versionesservice } from '../../services/versionesservice';
import { Ingredientesservice } from '../../services/ingredientesservice';
import { Productosrestriccionservice } from '../../services/productosrestriccionservice';
import { Restriccionservice } from '../../services/restriccionservice';
import { Atencionesservice } from '../../services/atencionesservice';
import { Aprobacionesmenuservice } from '../../services/aprobacionesmenuservice';
import { Usersservice } from '../../services/usersservice';
import { Roleservice } from '../../services/roleservice';
import { RoleListDTO } from '../../models/RoleListDTO';
import { conRoles } from '../usuarioscomponent/usuarias-util';
import { MenuSemanalDTO } from '../../models/MenuSemanalDTO';
import { PlatoDelMenuDTO } from '../../models/PlatoDelMenuDTO';
import { PlatoDTO } from '../../models/PlatoDTO';
import { VersionRecetaDTO } from '../../models/VersionRecetaDTO';
import { IngredienteDTO } from '../../models/IngredienteDTO';
import { ProductoRestriccionDTO } from '../../models/ProductoRestriccionDTO';
import { RestriccionAlimentariaDTO } from '../../models/RestriccionAlimentariaDTO';
import { AtencionRestriccionDTO } from '../../models/AtencionRestriccionDTO';
import { AprobacionMenuDTO } from '../../models/AprobacionMenuDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { Choques } from './cocina-util';

export interface DatosMenu {
  menus: MenuSemanalDTO[];
  platosMenu: PlatoDelMenuDTO[];
  platos: PlatoDTO[];
  versiones: VersionRecetaDTO[];
  ingredientes: IngredienteDTO[];
  vinculos: ProductoRestriccionDTO[];
  restricciones: RestriccionAlimentariaDTO[];
  atenciones: AtencionRestriccionDTO[];
  aprobaciones: AprobacionMenuDTO[];
  usuarias: UsersListDTO[];
}

// Todo lo que necesitan Armar menú, Aprobar menú y Menú de la semana, en una sola carga.
// Si una lista secundaria falla, la pantalla sigue (con esa lista vacía).
@Injectable({ providedIn: 'root' })
export class Menudatos {
  private readonly mS = inject(Menussemanalesservice);
  private readonly pmS = inject(Platosdelmenuservice);
  private readonly pS = inject(Platosservice);
  private readonly vS = inject(Versionesservice);
  private readonly iS = inject(Ingredientesservice);
  private readonly prS = inject(Productosrestriccionservice);
  private readonly rS = inject(Restriccionservice);
  private readonly aS = inject(Atencionesservice);
  private readonly apS = inject(Aprobacionesmenuservice);
  private readonly uS = inject(Usersservice);
  private readonly roS = inject(Roleservice);

  cargar(): Observable<DatosMenu> {
    return forkJoin({
      menus: this.mS.list(),
      platosMenu: this.pmS.list(),
      platos: this.pS.list(),
      versiones: this.vS.list().pipe(catchError(() => of([] as VersionRecetaDTO[]))),
      ingredientes: this.iS.list().pipe(catchError(() => of([] as IngredienteDTO[]))),
      vinculos: this.prS.list().pipe(catchError(() => of([] as ProductoRestriccionDTO[]))),
      restricciones: this.rS.list().pipe(catchError(() => of([] as RestriccionAlimentariaDTO[]))),
      atenciones: this.aS.list().pipe(catchError(() => of([] as AtencionRestriccionDTO[]))),
      aprobaciones: this.apS.list().pipe(catchError(() => of([] as AprobacionMenuDTO[]))),
      usuarias: this.uS.list().pipe(catchError(() => of([] as UsersListDTO[]))),
      roles: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))),
    }).pipe(map(({ roles, ...d }) => ({ ...d, usuarias: conRoles(d.usuarias, roles) })));
  }

  choques(d: DatosMenu): Choques {
    return new Choques(d.restricciones, d.vinculos, d.ingredientes, d.atenciones, d.usuarias);
  }
}
