import { cocineraDe, proximaCocina, quienTiene } from './cocinera-util';
import { TurnoDTO } from '../../models/TurnoDTO';
import { ExcepcionTurnoDTO } from '../../models/ExcepcionTurnoDTO';
import { UsersListDTO } from '../../models/UsersListDTO';

const usuarias = [{ id: 1, apodo: 'Dayana' }, { id: 2, apodo: 'Milagros' }, { id: 3, apodo: 'Eva' }] as UsersListDTO[];
const turno = (x: Partial<TurnoDTO>): TurnoDTO => ({ ...new TurnoDTO(), idTurno: 10, tipoActividad: 'COCINA', fechaProgramada: '2026-12-29', idUsuario: 2, ...x });
const cambio = (estado: string): ExcepcionTurnoDTO => ({ ...new ExcepcionTurnoDTO(), idTurno: 10, idSustituta: 3, estado });

describe('cocineraDe', () => {
  it('dice a todas quién cocina, aunque no les toque', () => {
    expect(cocineraDe('2026-12-29', [turno({})], usuarias, [], 1)).toBe('Milagros');
  });

  it('dice «Tú» a la que le toca', () => {
    expect(cocineraDe('2026-12-29', [turno({})], usuarias, [], 2)).toBe('Tú');
  });

  it('queda vacío si ese día no hay turno, se canceló o es de otra actividad', () => {
    expect(cocineraDe('2026-12-30', [turno({})], usuarias)).toBe('');
    expect(cocineraDe('2026-12-29', [turno({ estado: 'CANCELADO' })], usuarias)).toBe('');
    expect(cocineraDe('2026-12-29', [turno({ tipoActividad: 'BASURA' })], usuarias)).toBe('');
  });

  it('muestra a la sustituta solo si el cambio está aprobado', () => {
    expect(cocineraDe('2026-12-29', [turno({})], usuarias, [cambio('APROBADA')], 1)).toBe('Eva');
    expect(cocineraDe('2026-12-29', [turno({})], usuarias, [cambio('PENDIENTE')], 1)).toBe('Milagros');
  });

  it('une los nombres si son dos', () => {
    expect(cocineraDe('2026-12-29', [turno({}), turno({ idTurno: 11, idUsuario: 3 })], usuarias)).toBe('Milagros y Eva');
  });
});

describe('quienTiene y proximaCocina', () => {
  it('basura y compras salen con el domingo de su semana', () => {
    const t = [turno({ tipoActividad: 'BASURA', fechaProgramada: '2026-12-27', idUsuario: 3 })];
    expect(quienTiene('BASURA', '2026-12-27', t, usuarias)).toBe('Eva');
    expect(quienTiene('COMPRAS', '2026-12-27', t, usuarias)).toBe('');
  });

  it('busca el siguiente día con cocinera y salta los cancelados', () => {
    const t = [turno({ idTurno: 12, fechaProgramada: '2026-12-30', idUsuario: 3 }), turno({ estado: 'CANCELADO' })];
    expect(proximaCocina('2026-12-24', t, usuarias, [], 1)).toEqual({ fecha: '2026-12-30', quien: 'Eva' });
    expect(proximaCocina('2026-12-30', t, usuarias)).toBeNull();
  });
});
