import { correccionPendiente, desacuerdosPorDecidir, porCorregir } from './desacuerdo-util';
import { EntregaDTO } from '../../models/EntregaDTO';
import { TurnoDTO } from '../../models/TurnoDTO';
import { NotificacionListDTO } from '../../models/NotificacionListDTO';

const entrega = (x: Partial<EntregaDTO>): EntregaDTO => ({ ...new EntregaDTO(), idEntrega: 1, idTurno: 10, estadoRevision: 'OBSERVADA', fechaEntrega: '2026-12-31T10:00:00', fechaRevision: '2026-12-31T18:00:00', fechaLimiteCorreccion: '2027-01-02T18:00:00', ...x });
const turnos = [{ ...new TurnoDTO(), idTurno: 10, idUsuario: 7, fechaProgramada: '2026-12-31' }];
const pedido = (x: Partial<NotificacionListDTO>): NotificacionListDTO => ({ ...new NotificacionListDTO(), tipo: 'PEDIDO', mensaje: '[REVISION] Sí limpié', idEvento: 7, idUsuario: 1, ...x });

describe('desacuerdos de limpieza', () => {
  it('una rechazada espera decisión y sale de la lista cuando la administración decide', () => {
    expect(desacuerdosPorDecidir([entrega({ estadoRevision: 'RECHAZADA' })], turnos, []).length).toBe(1);
    expect(desacuerdosPorDecidir([entrega({ estadoRevision: 'RECHAZADA', decisionAdmin: 'MANTENER_RECHAZO' })], turnos, []).length).toBe(0);
  });

  it('una observada solo es desacuerdo si la dueña reclamó y aún no la corrige', () => {
    expect(desacuerdosPorDecidir([entrega({})], turnos, []).length).toBe(0);
    expect(desacuerdosPorDecidir([entrega({})], turnos, [pedido({})]).length).toBe(1);
    expect(desacuerdosPorDecidir([entrega({})], turnos, [pedido({ mensaje: '[TURNO] No puedo' })]).length).toBe(0);
    expect(desacuerdosPorDecidir([entrega({})], turnos, [pedido({ idEvento: 8 })]).length).toBe(0);
    expect(desacuerdosPorDecidir([entrega({ fechaEntrega: '2026-12-31T20:00:00' })], turnos, [pedido({})]).length).toBe(0);
    expect(desacuerdosPorDecidir([entrega({ decisionAdmin: 'NUEVA_CORRECCION' })], turnos, [pedido({})], '2027-01-01T09:00:00').length).toBe(0);
  });

  it('si vence el plazo que dio la administración sin corregir, el caso vuelve', () => {
    const e = entrega({ decisionAdmin: 'NUEVA_CORRECCION' });
    expect(desacuerdosPorDecidir([e], turnos, [], '2027-01-03T09:00:00').length).toBe(1);
    expect(desacuerdosPorDecidir([{ ...e, fechaEntrega: '2027-01-01T09:00:00' }], turnos, [], '2027-01-03T09:00:00').length).toBe(0);
  });

  it('la corrección sigue disponible al cambiar de mes, hasta que vence', () => {
    expect(correccionPendiente([entrega({})], turnos, '2027-01-01T09:00:00')?.idEntrega).toBe(1);
    expect(correccionPendiente([entrega({})], turnos, '2027-01-03T09:00:00')).toBeNull();
    expect(correccionPendiente([entrega({})], [], '2027-01-01T09:00:00')).toBeNull();
    expect(porCorregir(entrega({ fechaEntrega: '2027-01-01T09:00:00' }))).toBe(false);
  });
});
