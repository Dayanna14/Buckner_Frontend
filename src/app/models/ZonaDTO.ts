// Zona de limpieza (ZonaDTOInsert / ZonaDTOList)
export class ZonaDTO {
  idZona: number | null = null;
  nombre: string = '';
  descripcion: string | null = null;
  frecuencia: string = 'SEMANAL';
  activa: boolean = true;
  esfuerzoEstimado: number | null = null;
  agrupable: boolean | null = true;
}
