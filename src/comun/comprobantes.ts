/** Límites de CU23 RN11, los mismos que controla la API: sirven para avisar antes de subir. */
export const TAMANO_MAXIMO_COMPROBANTE = 5 * 1024 * 1024;
export const TIPOS_DE_COMPROBANTE = ['image/jpeg', 'image/png', 'application/pdf'];

/** null si se puede subir. */
export function problemaDelArchivo(archivo: { type: string; size: number }): string | null {
  if (!TIPOS_DE_COMPROBANTE.includes(archivo.type)) return 'Elegí una foto JPG o PNG, o un PDF.';
  if (archivo.size > TAMANO_MAXIMO_COMPROBANTE) return 'El archivo pesa más de 5 MB. Elegí uno más liviano.';
  return null;
}
