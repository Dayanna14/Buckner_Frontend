export class PropuestaDelegacionListDTO {
  idPropuesta: number = 0;
  idCandidata: number = 0;
  apodoCandidata: string = '';
  fechaPropuesta: string = '';
  estado: string = 'PENDIENTE';
  idRegistradoPor: number | null = null;
  observacion: string | null = null;
  decididoPor: string | null = null;
  fechaDecision: string | null = null;
}
