// Pendiente de la casa: platos sucios, cosas sin guardar, «no tocar»… (PendienteCasaDTO)
export class PendienteCasaDTO {
  idPendiente: number | null = null;
  tipo: string = 'PLATOS_SUCIOS';
  lugar: string | null = null;
  mensaje: string | null = null;
  urlFoto: string | null = null;
  estado: string = 'ABIERTO';
  fecha: string | null = null;
  idReportadoPor: number | null = null;
  apodoReportadoPor: string | null = null;
  idResponsable: number | null = null;
  apodoResponsable: string | null = null;
  idResueltoPor: number | null = null;
  apodoResueltoPor: string | null = null;
  fechaResuelto: string | null = null;
}
