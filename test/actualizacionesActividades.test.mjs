import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { setTimeout as esperar } from 'node:timers/promises';

registerHooks({
  resolve(specifier, contexto, siguiente) {
    try {
      return siguiente(specifier, contexto);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return siguiente(specifier + '.ts', contexto);
      throw error;
    }
  },
});
const { conectarActualizacionesDeActividades, refrescarActividadesDelUsuario, suscribirActualizacionDeActividades } =
  await import('../src/comun/actualizacionesActividades.ts');

function canal() {
  const eventos = new Map();
  return {
    on(nombre, fn) {
      eventos.set(nombre, fn);
    },
    off(nombre, fn) {
      if (eventos.get(nombre) === fn) eventos.delete(nombre);
    },
    emitir(nombre, datos) {
      eventos.get(nombre)?.(datos);
    },
    eventos,
  };
}

describe('CU10 → CU08: Explorar recibe nuevas actividades', () => {
  it('refresca las secciones de la sesión y agrupa varias altas sin avisar a otra cuenta', async () => {
    const socket = canal();
    const cerrar = conectarActualizacionesDeActividades(socket, 'ana');
    const llamadas = [0, 0, 0, 0];
    const salir = ['ana', 'ana', 'ana', 'bruno'].map((usuarioId, i) =>
      suscribirActualizacionDeActividades(usuarioId, () => {
        llamadas[i]++;
      }),
    );
    try {
      socket.emitir('actividades:actualizadas', { actividadId: 'a1' });
      socket.emitir('actividades:actualizadas', { actividadId: 'a2' });
      await esperar(160);
      assert.deepEqual(llamadas, [1, 1, 1, 0]);
    } finally {
      salir.forEach((desconectar) => desconectar());
      cerrar();
    }
  });

  it('recupera las altas perdidas al conectar y volver a primer plano', async () => {
    const socket = canal();
    const cerrar = conectarActualizacionesDeActividades(socket, 'ana');
    let llamadas = 0;
    const salir = suscribirActualizacionDeActividades('ana', () => {
      llamadas++;
    });
    try {
      socket.emitir('connect');
      await esperar(160);
      refrescarActividadesDelUsuario('ana');
      await esperar(160);
      assert.equal(llamadas, 2);
    } finally {
      salir();
      cerrar();
    }
  });

  it('ignora eventos inválidos y sigue escuchando el próximo evento válido', async () => {
    const socket = canal();
    const cerrar = conectarActualizacionesDeActividades(socket, 'ana');
    let llamadas = 0;
    const salir = suscribirActualizacionDeActividades('ana', () => {
      llamadas++;
    });
    try {
      for (const dato of [null, {}, 'a1', { actividadId: 3 }, { actividadId: '' }, { actividadId: '  ' }]) {
        socket.emitir('actividades:actualizadas', dato);
      }
      await esperar(160);
      assert.equal(llamadas, 0);
      socket.emitir('actividades:actualizadas', { actividadId: 'a1' });
      await esperar(160);
      assert.equal(llamadas, 1);
    } finally {
      salir();
      cerrar();
    }
  });

  it('desmontar cancela el refresco pendiente y retira todos los listeners', async () => {
    const socket = canal();
    const cerrar = conectarActualizacionesDeActividades(socket, 'ana');
    let llamadas = 0;
    const salir = suscribirActualizacionDeActividades('ana', () => {
      llamadas++;
    });
    socket.emitir('actividades:actualizadas', { actividadId: 'a1' });
    await Promise.resolve();
    salir();
    cerrar();
    socket.emitir('actividades:actualizadas', { actividadId: 'a2' });
    await esperar(160);
    assert.equal(llamadas, 0);
    assert.equal(socket.eventos.size, 0);
  });
});
