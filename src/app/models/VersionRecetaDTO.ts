// Versión de la receta de un plato (/api/versiones-receta)
export class VersionRecetaDTO {
  idVersion: number | null = null;
  idPlato: number | null = null;
  version: number = 1;
  fechaInicio: string = '';
  estado: string = 'VIGENTE';
}
