export class EntregaLimpiezaListDTO {
  idEntrega: number = 0;
  turnoIdTurno: number = 0;
  turnoTipo: string = '';
  receptoraId: number = 0;
  receptoraApodo: string = '';
  intento: number = 0;
  estado: string = '';
  fotoUrl: string | null = null;
  fecha: string = ''; // "AAAA-MM-DDTHH:mm:ss"
  fechaRevision: string | null = null; // "AAAA-MM-DDTHH:mm:ss"
  comentario: string | null = null;
  adminResolvioId: number | null = null;
  adminResolvioApodo: string | null = null;
}
