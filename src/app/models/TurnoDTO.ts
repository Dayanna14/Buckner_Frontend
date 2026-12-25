// Turno de limpieza, cocina, compras o basura (TurnoDTO)
export class TurnoDTO {
  idTurno: number | null = null;
  tipoActividad: string = 'LIMPIEZA';
  fechaProgramada: string = '';
  estado: string = 'PENDIENTE';
  observaciones: string | null = null;
  idUsuario: number | null = null;
  idZona: number | null = null;
  idGrupoLimpieza: number | null = null;
  fechaGeneracion: string | null = null;
  origen: string | null = null;
  urlEvidencia?: string | null = null; // fotos de la cocina limpia, separadas por espacio
  fechaCumplido?: string | null = null;
  platosDescontados?: string[] | null = null; // al cerrar la cocina: lo que bajó de la despensa
}
