import { PeriodoEconomicoDTO } from './PeriodoEconomicoDTO';

export type TipoAviso = 'RECIBO_FALTA' | 'OTRO_NOMBRE' | 'FOTO_PEDIDA' | 'SIN_COMPROBANTE';

// Algo que la administración debe mirar antes de cerrar el mes
export class AvisoGastoDTO {
  tipo: TipoAviso = 'SIN_COMPROBANTE';
  titulo: string = '';
  detalle: string = '';
  idGasto: number | null = null;
  idComprobante: number | null = null;
  numero: number | null = null; // recibo de Buckner que falta
}

// Un gasto con los datos de su comprobante, como va en el informe
export class FilaInformeDTO {
  idGasto: number = 0;
  idComprobante: number | null = null;
  fecha: string = '';
  tienda: string | null = null;
  tipo: string | null = null;
  serie: string | null = null;
  numero: string | null = null;
  detalle: string = '';
  monto: number = 0;
  idCategoria: number = 0;
  fotoUrl: string | null = null;
  apodo: string = '';
  fotoObservada: boolean | null = null;
}

export class InformeMesDTO {
  periodo: PeriodoEconomicoDTO = new PeriodoEconomicoDTO();
  filas: FilaInformeDTO[] = [];
  avisos: AvisoGastoDTO[] = [];
}
