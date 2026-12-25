export class CategoriaGastoListDTO {
  idCategoria: number = 0;
  nombre: string = '';
  codigo: string | null = null; // código para la hoja (0302 a 0305)
  orden: number | null = null;  // lugar en el informe
  activa: boolean = true;
}
