// Plato del recetario (/api/platos)
export class PlatoDTO {
  idPlato: number | null = null;
  nombre: string = '';
  tipoProteina: string = '';
  activo: boolean = true;
  sugeridoPorIa: boolean = false;
}
