import { ProductoDTO } from '../../models/ProductoDTO';
import { Renglon, contenidoDe, leerRenglones, sugerir } from './productos-util';

const prod = (idProducto: number, nombre: string, unidad: string): ProductoDTO => ({ ...new ProductoDTO(), idProducto, nombre, unidad });
const CATALOGO = [prod(1, 'Arroz', 'kg'), prod(2, 'Avena entera', 'kg'), prod(3, 'Avena molida', 'kg'), prod(4, 'Leche evaporada', 'lata'), prod(5, 'Leche condensada', 'lata'),
  prod(6, 'Huevos', 'unidad'), prod(7, 'Limón', 'kg'), prod(8, 'Sal', 'kg'), prod(9, 'Salsa de tomate (Pomarola)', 'unidad'), prod(10, 'Tomate', 'kg'), prod(11, 'Vinagre', 'ml'), prod(12, 'Choclo', 'unidad')];
const r = (texto: string, unidades = 1, porPeso = false): Renglon => ({ texto, codigo: null, unidades, importe: 1, porPeso, comprobado: true });
const mejor = (t: string) => sugerir(t, CATALOGO, new Set())[0];

describe('los productos de la boleta', () => {
  it('supermercado: resta los descuentos aunque se pierda el signo, y suma el total', () => {
    const x = leerRenglones(['COMPANIA FOOD RETAIL S.A.C.', 'CAJERO : 453', '7451110880151 BI0ACARGA400 34.90', '0759316871698 BI00LEARG110 43.90', '3031585AUSPICIAD0R 24.00',
      '7509546704463 PALM0LIV 760 24.90', '3042453DESCUENT0 5.00-', 'TOTAL DESCUENTO 29.00-', 'SUBTOTAL S/ 74.70'], 74.7);
    expect(x.cuadra).toBe(true);
    expect(x.items.map((i) => i.importe)).toEqual([34.9, 19.9, 19.9]);
    expect(x.items[0].codigo).toBe('7451110880151');
  });

  it('mayorista: el nombre arriba y la cantidad abajo, por unidad o por peso', () => {
    const x = leerRenglones(['FECHA 20/12/2026 10:22', '7750000237571 AVENA QUAKER 900G', '6 UN X 8.90 53.40', 'LIMON', '2.359 KG X 6.80 16.04', 'OP. GRAVADA 58.85', 'IMPORTE TOTAL S/ 69.44'], 69.44);
    expect(x.cuadra).toBe(true);
    expect(x.items.map((i) => [i.texto, i.unidades, i.importe, i.porPeso])).toEqual([['AVENA QUAKER 900G', 6, 53.4, false], ['LIMON', 2.359, 16.04, true]]);
  });

  it('factura en tabla, también con precios sin IGV', () => {
    const x = leerRenglones(['CANT UND DESCRIPCION P.UNIT IMPORTE', '3 NIU ARROZ COSTENO 5KG 24.50 73.50', '12 NIU ACEITE PRIMOR 1L 11.80 141.60', 'IMPORTE TOTAL S/ 215.10'], 215.1);
    expect([x.cuadra, x.items.map((i) => i.unidades)]).toEqual([true, [3, 12]]);
    const y = leerRenglones(['2 NIU ARROZ 5KG 50.00 100.00', 'OP. GRAVADA 100.00', 'TOTAL 118.00'], 118);
    expect([y.cuadra, y.items[0].importe]).toEqual([true, 118]);
  });

  it('si falta un renglón, avisa que la suma no da', () => {
    expect(leerRenglones(['ARROZ 5KG 24.50', 'TOTAL 60.00'], 60).cuadra).toBe(false);
    expect(leerRenglones(['~~', '马 口 1'], 17).items).toEqual([]);
  });

  it('reconoce lo claro y pregunta lo dudoso', () => {
    expect(mejor('ARROZ COSTENO EXTRA 5KG')).toEqual({ idProducto: 1, seguro: true });
    expect(mejor('LECHE GLORIA EVAP 390G')).toEqual({ idProducto: 4, seguro: true });
    expect(mejor('SALSA DE TOMATE')).toEqual({ idProducto: 9, seguro: true });
    expect(mejor('AVN X 2KG').seguro).toBe(false); // ¿entera o molida?
    expect(mejor('JUGO DE LIMON').seguro).toBe(false);
    expect(mejor('COL TAC3X100')).toBeUndefined();
  });

  it('calcula cuánto sube en la unidad de la despensa', () => {
    expect(contenidoDe(r('ARROZ 5KG'), 'kg')).toBe(5);
    expect(contenidoDe(r('AVENA 900G'), 'kg')).toBe(0.9);
    expect(contenidoDe(r('VINAGRE FIRME 1L'), 'ml')).toBe(1000);
    expect(contenidoDe(r('HUEVOS X 30 UND'), 'unidad')).toBe(30);
    expect(contenidoDe(r('LIMON', 2.3, true), 'kg')).toBe(1);
    expect(contenidoDe(r('PECHUGA DE POLLO'), 'kg')).toBeNull(); // no dice cuánto pesa: se pregunta
  });
});
