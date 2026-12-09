import { Observable } from './observable';

interface CanalDeActividades {
  on(evento: string, escuchar: (datos: unknown) => void): unknown;
  off(evento: string, escuchar: (datos: unknown) => void): unknown;
}

const cambios = new Observable<string>((error) => console.error('Falló la actualización de Explorar', error));

/** CU10 → CU08: reutiliza el socket de la sesión; la actividad se consulta siempre por HTTP con sus filtros. */
export function conectarActualizacionesDeActividades(canal: CanalDeActividades, usuarioId: string): () => void {
  function recibir(datos: unknown) {
    if (typeof datos !== 'object' || datos === null || !('actividadId' in datos)) return;
    if (typeof datos.actividadId !== 'string' || !datos.actividadId.trim()) return;
    refrescarActividadesDelUsuario(usuarioId);
  }
  // Incluye la primera conexión: puede haber altas entre la carga HTTP y la apertura del socket.
  const alConectar = () => refrescarActividadesDelUsuario(usuarioId);
  canal.on('actividades:actualizadas', recibir);
  canal.on('connect', alConectar);
  return () => {
    canal.off('actividades:actualizadas', recibir);
    canal.off('connect', alConectar);
  };
}

/** Recupera altas perdidas durante una desconexión o mientras la app estaba en segundo plano. */
export function refrescarActividadesDelUsuario(usuarioId: string): void {
  cambios.notificar(usuarioId);
}

/** Agrupa las altas cercanas; al desmontar cancela también el refresco que todavía no comenzó. */
export function suscribirActualizacionDeActividades(usuarioId: string, recargar: () => void): () => void {
  let vigente = true;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const desconectar = cambios.suscribir((usuarioDelCambio) => {
    if (!vigente || usuarioDelCambio !== usuarioId || temporizador) return;
    temporizador = setTimeout(() => {
      temporizador = undefined;
      if (vigente) recargar();
    }, 100);
  });
  return () => {
    vigente = false;
    desconectar();
    clearTimeout(temporizador);
  };
}
