// Decisión del equipo técnico sobre la candidata sorteada (PUT /api/propuestas-delegacion)
export class PropuestaDelegacionInsertDTO {
  idPropuesta: number = 0;
  estado: string = 'APROBADA';
  observacion: string | null = null;
  decididoPor: string = '';
}
