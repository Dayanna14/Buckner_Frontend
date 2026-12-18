export class CargoInstitucionalDTO {
  idCargo: number | null = null;
  idUsuario: number | null = null;
  apodoUsuario: string = '';
  nombreCargo: string = '';
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string | null = null;
}
