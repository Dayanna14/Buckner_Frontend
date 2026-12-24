import { proximoCumple, proximosCumples, textoCumple } from './cumpleanos-util';
import { UsersListDTO } from '../../models/UsersListDTO';

describe('cumpleaños', () => {
  it('muestra el día y el mes', () => {
    expect(textoCumple('01-05')).toBe('5 de enero');
    expect(textoCumple(null)).toBe('');
  });

  it('cuenta los días y pasa al año siguiente', () => {
    expect(proximoCumple('12-24', '2026-12-24')).toEqual({ fecha: '2026-12-24', dias: 0 });
    expect(proximoCumple('01-05', '2026-12-24')).toEqual({ fecha: '2027-01-05', dias: 12 });
  });

  it('el 29 de febrero se celebra el 28 si el año no es bisiesto', () => {
    expect(proximoCumple('02-29', '2027-02-01').fecha).toBe('2027-02-28');
    expect(proximoCumple('02-29', '2028-02-01').fecha).toBe('2028-02-29');
  });

  it('ordena por el más cercano y no muestra a quien no lo puso ni a las dadas de baja', () => {
    const u = [{ id: 1, apodo: 'Eva', enabled: true, cumpleanos: '03-01' }, { id: 2, apodo: 'Ana', enabled: true, cumpleanos: '12-25' }, { id: 3, apodo: 'Luz', enabled: true, cumpleanos: null }, { id: 4, apodo: 'Sol', enabled: false, cumpleanos: '12-26' }] as UsersListDTO[];
    expect(proximosCumples(u, '2026-12-24').map((c) => c.apodo)).toEqual(['Ana', 'Eva']);
  });
});
