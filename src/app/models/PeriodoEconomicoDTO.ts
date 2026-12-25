export class GrupoGastoDTO {
  idCategoria: number = 0;
  nombre: string = '';
  codigo: string | null = null;
  total: number = 0;
  cantidad: number = 0;
}

// El dinero de un mes. Lo gastado, el saldo y lo que falta devolver los calcula el backend
export class PeriodoEconomicoDTO {
  idPeriodo: number | null = null;
  mes: string = '';
  montoRecibido: number = 0;
  fechaRecepcion: string | null = null;
  comisionBancaria: number = 0;
  montoDevuelto: number | null = null;
  fechaDevolucion: string | null = null;
  constanciaUrl: string | null = null;
  estado: string = 'ABIERTO';
  gastado: number = 0;
  cantidadGastos: number = 0;
  saldo: number = 0;
  porDevolver: number = 0;
  grupos: GrupoGastoDTO[] = [];
}
