// Cambios de un aviso: edición o retiro (/api/historial-avisos)
export class HistorialAvisoDTO {
  idHistorialAviso: number = 0;
  idAviso: number = 0;
  accion: string = '';
  tituloAnterior: string | null = null;
  mensajeAnterior: string | null = null;
  tipoAnterior: string | null = null;
  activoAnterior: boolean | null = null;
  idUsuario: number = 0;
  apodoUsuario: string = '';
  fecha: string | null = null;
}
