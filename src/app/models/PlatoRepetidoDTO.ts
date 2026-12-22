// Plato del menú que ya se preparó hace poco (GET /api/menus-semanales/repetidos/{idMenu})
export class PlatoRepetidoDTO {
  fecha: string = '';
  plato: string = '';
  ultimaVez: string = '';
}
