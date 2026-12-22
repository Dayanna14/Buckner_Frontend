// Ingrediente de una versión de receta, cantidad por persona (/api/ingredientes-plato)
export class IngredienteDTO {
  idIngrediente: number | null = null;
  cantidadPorPersona: number = 0;
  idPlato: number | null = null;
  idProducto: number | null = null;
  idVersion: number | null = null;
  numeroVersion: number | null = null;
  nombreProducto: string | null = null;
  unidadProducto: string | null = null;
}
