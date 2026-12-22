// Conteo mensual de la despensa (/api/inventarios-mensuales)
export class InventarioMensualDTO {
  idInventario: number | null = null;
  mes: string = '';
  fechaConteo: string = '';
  estado: string = 'ABIERTO';
  idRegistradoPor: number | null = null;
  apodoRegistradoPor: string | null = null;
}
