// Si dos zonas pueden ir en el mismo grupo (CompatibilidadZonaDTO)
export class CompatibilidadZonaDTO {
  idCompatibilidad: number | null = null;
  idZonaOrigen: number | null = null;
  idZonaDestino: number | null = null;
  permitida: boolean = true;
}
