import { RUC_BUCKNER, deLetras, deQR, grupoSugerido, juntar, rucValido } from './lectura-util';

const HOY = '2026-12-24';
const BOLETA = ['COMPANIA FOOD RETAIL S.A.C.', 'RUC 20608^00393', 'CAL. CESAR MORELL 181 P-3', 'BOLETA DE VENTA ÉLECTRONICA', 'BA93-07323836',
  '7509546704463 PALM0LIV 760 24.90', 'TOTAL DESCUENTO 29.00-', 'SUBTOTAL S/ 180.60', 'I.G.V. S/ 27.55', 'IMP0RTE 10TAL S7 160.60', 'TOTAL A PAGAR S/ 180.60'];
const GASTADO = ['DISTRIBUIDORA EJEMPLO EMPRESA INDIVIDUAL', 'LT . O1 MZ C', 'RUC: 20612177032', 'CACTURA LECTRÓNICA: FWOT- O 0031', 'Ceche: 2020-12-23 iora: 13: 45',
  'Cliente: BUCKNER PERNd', 'Documento: 20513860511', 'I.G.V S/2.59', 'IMPORTE TOTAL S/17.00'];

describe('lectura del comprobante', () => {
  it('saca todo del QR y descarta el DNI del cliente', () => {
    const l = deQR('20608300393|03|BA93|07323836|27.55|180.60|2026-12-13|1|12345678|');
    expect([l.tipo, l.serie, l.numero, l.total, l.fecha, l.rucEmisor]).toEqual(['B', 'BA93', '7323836', 180.6, '2026-12-13', '20608300393']);
    expect(l.rucCliente).toBe('');
    expect(l.seguros.size).toBe(6);
  });

  it('reconoce la factura a nombre de Buckner y la fecha con barras', () => {
    const l = deQR(`20612177032|01|F001|2833|10.53|69.00|22/12/2026|6|${RUC_BUCKNER}|`);
    expect([l.tipo, l.fecha, l.rucCliente]).toEqual(['F', '2026-12-22', RUC_BUCKNER]);
  });

  it('comprueba el RUC con su último número', () => {
    expect(rucValido('20608300393')).toBe(true);
    expect(rucValido('20608710393')).toBe(false);
  });

  it('con letras elige el total que cuadra con el IGV, no el mal leído', () => {
    const l = deLetras(BOLETA, HOY);
    expect(l.total).toBe(180.6);
    expect(l.seguros.has('total')).toBe(true);
    expect([l.tipo, l.serie, l.numero, l.tienda]).toEqual(['B', 'BA93', '7323836', 'COMPANIA FOOD RETAIL S.A.C.']);
    expect(l.rucEmisor).toBe(''); // le falta un número: mejor preguntar que inventar
  });

  it('un ticket gastado junta los pedazos del QR con las letras', () => {
    const l = juntar(null, { '1|FW01|31|17.00': 5 }, GASTADO, HOY);
    expect([l.tipo, l.serie, l.numero, l.total]).toEqual(['F', 'FW01', '31', 17]);
    expect([l.rucEmisor, l.rucCliente, l.fecha]).toEqual(['20612177032', RUC_BUCKNER, '2026-12-23']);
    expect(l.seguros.has('fecha')).toBe(false); // el año estaba mal leído: se pide revisarla
  });

  it('un papel ilegible no inventa datos', () => {
    const l = juntar(null, {}, ['~~', '马 口 1'], HOY);
    expect([l.tipo, l.numero, l.total, l.fecha, l.rucEmisor]).toEqual([null, '', null, '', '']);
  });

  it('propone el grupo por lo que se compró', () => {
    expect(grupoSugerido(BOLETA)).toBe('Aseo, vivienda y vestido');
    expect(grupoSugerido(['ARR0Z 5 KG'])).toBe('Alimentación');
    expect(grupoSugerido(['Producto Libre'])).toBeNull();
  });
});
