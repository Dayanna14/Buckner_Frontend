// Cómo se atiende una restricción en un plato del menú (/api/atenciones-restriccion)
export class AtencionRestriccionDTO {
  idAtencion: number | null = null;
  idPlatoMenu: number | null = null;
  idRestriccion: number | null = null;
  alternativa: string = '';
  idRegistradoPor: number | null = null;
  apodoRegistradoPor: string | null = null;
  fechaRegistro: string | null = null;
}
