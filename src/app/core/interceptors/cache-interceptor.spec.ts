import { duracionDe } from './cache-interceptor';

describe('memoria de consultas', () => {
  it('los catálogos se recuerdan 10 minutos; lo que cambia, 1 minuto', () => {
    expect(duracionDe('http://x/api/platos')).toBe(600_000);
    expect(duracionDe('http://x/api/ingredientes-plato')).toBe(600_000);
    expect(duracionDe('http://x/api/turnos')).toBe(60_000);
    expect(duracionDe('http://x/api/platos-menu')).toBe(60_000);
    expect(duracionDe('http://x/api/platos/5')).toBe(60_000);
  });
});
