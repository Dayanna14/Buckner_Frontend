import { MENSAJE_AVISOS, TiempoAgotado, aBytes, conLimite } from './pushservice';

describe('activar avisos', () => {
  it('si un paso no termina nunca, se corta y dice el motivo', async () => {
    const e = await conLimite(new Promise(() => {}), 20, 'no-listo').catch((x) => x);
    expect(e).toBeInstanceOf(TiempoAgotado);
    expect(MENSAJE_AVISOS[(e as TiempoAgotado).motivo]).toContain('Ciérrala');
  });

  it('si termina a tiempo, devuelve su valor o su error', async () => {
    expect(await conLimite(Promise.resolve(5), 1000, 'no-listo')).toBe(5);
    await expect(conLimite(Promise.reject(new Error('x')), 1000, 'no-listo')).rejects.toThrow('x');
  });

  it('convierte la clave a bytes', () => {
    expect([...aBytes('_-8B')]).toEqual([255, 239, 1]);
    expect([...aBytes('BA')]).toEqual([4]);
  });
});
