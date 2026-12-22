// Aviso de una usuaria: algo se acabó o está por acabarse (/api/reportes-despensa)
export class ReporteDespensaDTO {
  idReporte: number | null = null;
  fecha: string = '';
  tipo: string = 'AGOTADO';
  idProducto: number | null = null;
  idUsuario: number | null = null;
  nombreProducto: string | null = null;
  apodoUsuario: string | null = null;
}
