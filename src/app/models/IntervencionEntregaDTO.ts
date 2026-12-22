// Decisión de la administración en una entrega rechazada (PUT /api/entregas-limpieza/intervencion)
export class IntervencionEntregaDTO {
  idEntrega: number = 0;
  decision: string = 'ACEPTAR';
  observacion: string = '';
  diasAdicionales: number | null = null;
}
