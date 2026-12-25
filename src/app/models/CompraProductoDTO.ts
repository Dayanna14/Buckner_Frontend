// Un renglón del comprobante ya confirmado
export class CompraProductoDTO {
  texto: string | null = null;
  codigo: string | null = null;
  idProducto: number | null = null; // null: no va a la despensa
  unidades: number | null = null;
  cantidad: number | null = null; // en la unidad del producto
  importe: number | null = null;
}

// Lo que la app ya sabe de un renglón
export class ProductoReconocidoDTO {
  conocido: boolean = false;
  idProducto: number | null = null;
  contenido: number | null = null;
}

export class PrecioProductoDTO {
  idProducto: number = 0;
  precio: number = 0; // por kilo, litro o unidad
  fecha: string = '';
  tienda: string | null = null;
}
