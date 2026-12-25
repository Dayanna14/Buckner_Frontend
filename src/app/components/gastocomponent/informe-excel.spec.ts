import { Workbook } from 'exceljs';
import { FilaInformeDTO, InformeMesDTO } from '../../models/InformeMesDTO';
import { armarExcel, tipoDe } from './informe-excel';

const fila = (d: Partial<FilaInformeDTO>): FilaInformeDTO => ({ ...new FilaInformeDTO(), fecha: '2026-11-03', detalle: 'x', ...d });

function hoja() {
  const i = new InformeMesDTO();
  Object.assign(i.periodo, { mes: '2026-11', montoRecibido: 100, comisionBancaria: 4.5, montoDevuelto: 30.5, fechaDevolucion: '2026-11-30' });
  i.periodo.grupos = [{ idCategoria: 1, nombre: 'Alimentación', codigo: '0302', total: 65, cantidad: 2 }, { idCategoria: 2, nombre: 'Movilidad', codigo: '0304', total: 0, cantidad: 0 }];
  i.filas = [fila({ idCategoria: 1, monto: 40, tipo: 'F', serie: 'F001', numero: '00012' }), fila({ idCategoria: 1, monto: 25, tipo: 'R', numero: '005111' })];
  const w = new Workbook();
  armarExcel(w, i);
  return w.worksheets[0];
}

describe('El Excel del informe', () => {
  it('arrastra el saldo con las mismas fórmulas que usa la administración', () => {
    const s = hoja();
    expect(s.name).toBe('NOVIEMBRE 2026');
    expect(s.getCell('F4').value).toBe('Saldo del mes de OCTUBRE del 2026');
    expect(s.getCell('I7').value).toEqual({ formula: 'G7-H7', result: 95.5 });
    expect(s.getCell('I9').value).toEqual({ formula: 'I7-H9', result: 55.5 });
    expect(s.getCell('I10').value).toEqual({ formula: 'I9-H10', result: 30.5 });
    expect(s.getCell('H11').value).toEqual({ formula: 'SUM(H9:H10)', result: 65 });
    expect(s.getCell('I11').value).toEqual({ formula: 'I7-H11', result: 30.5 });
    expect(s.getCell('H13').value).toBe(0); // grupo sin gastos
    expect(s.getCell('H14').value).toEqual({ formula: 'H7+H11+H13', result: 69.5 });
    expect(s.getCell('I15').formula).toBe('I14-H15'); // devolvió todo: Excel muestra cero al abrirlo
  });

  it('escribe el número sin ceros y el código en cada fila', () => {
    const s = hoja();
    expect([s.getCell('A9').value, s.getCell('D9').value, s.getCell('E9').value, s.getCell('E10').value]).toEqual(['0302', 'F', 12, 5111]);
  });

  it('deduce el tipo de los comprobantes de antes', () => {
    expect([tipoDe(fila({ serie: 'F001' })), tipoDe(fila({ serie: 'B002' })), tipoDe(fila({}))]).toEqual(['F', 'B', '']);
  });
});
