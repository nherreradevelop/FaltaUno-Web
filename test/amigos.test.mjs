import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { setTimeout as esperar } from 'node:timers/promises';

// Los módulos de src importan sin extensión (como los resuelve Vite): se agrega ".ts" al resolverlos acá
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
const {
  agregarPagina,
  filtrarPorNombre,
  solicitudesDesdeLaUrl,
  clasificarErrorDeAmistad,
  MENSAJES_AMIGOS,
  opcionDeAmistad,
  pestanaDesdeLaUrl,
  PESTANAS_DE_SOLICITUDES,
  quitarDeLaLista,
  RUTA_SOLICITUDES_RECIBIDAS,
} = await import('../src/paginas/mensajesAmigos.ts');
const { conectarActualizacionesDeAmigos, EVENTO_AMIGOS_ACTUALIZADOS, refrescarAmigos, suscribirActualizacionDeAmigos } =
  await import('../src/comun/actualizacionesAmigos.ts');
const { rutaDeDestino } = await import('../src/notificaciones/notificaciones.ts');

/** Error con la forma de ErrorApi (estado + mensaje). */
function errorApi(estado, mensaje) {
  return Object.assign(new Error(mensaje), { estado, codigo: 'X' });
}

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

describe('CU06 – Gestionar lista de amigos (web)', () => {
  it('RN6: el perfil muestra la opción que corresponde a la relación', () => {
    assert.deepEqual(opcionDeAmistad('ninguna', null), { tipo: 'agregar' });
    assert.deepEqual(opcionDeAmistad('solicitudEnviada', 's1'), { tipo: 'enviada', solicitudId: 's1' });
    assert.deepEqual(opcionDeAmistad('solicitudRecibida', 's1'), { tipo: 'recibida', solicitudId: 's1' });
    assert.deepEqual(opcionDeAmistad('amigos', null), { tipo: 'amigos' });
    // Una solicitud sin id no se puede cancelar ni aceptar: se ofrece agregar y la API responde E1 si hace falta
    assert.deepEqual(opcionDeAmistad('solicitudEnviada', null), { tipo: 'agregar' });
  });

  it('E1 V2 y E2: los errores esperados muestran el mensaje de la API; 404 y 409 piden recargar', () => {
    assert.deepEqual(clasificarErrorDeAmistad(errorApi(409, 'Bruno quiere ser tu amigo.')), {
      mensaje: 'Bruno quiere ser tu amigo.',
      recargar: true,
    });
    assert.deepEqual(clasificarErrorDeAmistad(errorApi(404, 'Esta solicitud ya no está disponible.')), {
      mensaje: 'Esta solicitud ya no está disponible.',
      recargar: true,
    });
    assert.deepEqual(clasificarErrorDeAmistad(errorApi(429, 'Enviaste muchas solicitudes de amistad.')), {
      mensaje: 'Enviaste muchas solicitudes de amistad.',
      recargar: false,
    });
  });

  it('ER1: una falla técnica o de conexión muestra que la operación no pudo completarse, sin códigos internos', () => {
    for (const error of [errorApi(500, 'Error interno'), errorApi(0, 'Sin conexión'), new Error('x'), 'raro']) {
      assert.deepEqual(clasificarErrorDeAmistad(error), { mensaje: MENSAJES_AMIGOS.errorAlOperar, recargar: false });
    }
  });

  it('la pestaña sale de la URL; una desconocida abre Amigos', () => {
    assert.equal(pestanaDesdeLaUrl('recibidas'), 'recibidas');
    assert.equal(pestanaDesdeLaUrl('enviadas'), 'enviadas');
    assert.equal(pestanaDesdeLaUrl(null), 'amigos');
    assert.equal(pestanaDesdeLaUrl('otra'), 'amigos');
  });

  it('el bloque de solicitudes abre Recibidas, salvo que la URL pida Enviadas', () => {
    assert.deepEqual(
      PESTANAS_DE_SOLICITUDES.map(({ etiqueta }) => etiqueta),
      ['Recibidas', 'Enviadas'],
    );
    assert.equal(solicitudesDesdeLaUrl(null), 'recibidas');
    assert.equal(solicitudesDesdeLaUrl('recibidas'), 'recibidas');
    assert.equal(solicitudesDesdeLaUrl('enviadas'), 'enviadas');
  });

  it('A3: "Buscar en tus amigos" no distingue mayúsculas ni tildes; sin texto están todos', () => {
    const lista = [{ usuario: { nombre: 'Sofía Rodríguez' } }, { usuario: { nombre: 'Bruno Cabrera' } }];
    assert.deepEqual(filtrarPorNombre(lista, ' SOFIA '), [lista[0]]);
    assert.deepEqual(filtrarPorNombre(lista, 'xx'), []);
    assert.deepEqual(filtrarPorNombre(lista, ''), lista);
  });

  it('CU40 V3: la notificación de solicitud recibida lleva a la pestaña Recibidas', () => {
    assert.equal(rutaDeDestino({ tipo: 'solicitudesAmistad' }), RUTA_SOLICITUDES_RECIBIDAS);
    assert.equal(RUTA_SOLICITUDES_RECIBIDAS, '/amigos?pestana=recibidas');
    assert.equal(rutaDeDestino({ tipo: 'usuario', id: 'u1' }), '/usuarios/u1');
  });

  it('listas: quita el renglón respondido y "Ver más" no duplica lo que ya estaba', () => {
    const lista = [{ id: 'a' }, { id: 'b' }];
    assert.deepEqual(
      quitarDeLaLista(lista, (e) => e.id === 'a'),
      [{ id: 'b' }],
    );
    assert.deepEqual(
      agregarPagina(lista, [{ id: 'b' }, { id: 'c' }], (e) => e.id),
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    );
  });

  it('A1 paso 7: un aviso en vivo refresca la pantalla una sola vez y deja de hacerlo al desuscribir', async () => {
    const socket = canal();
    const cerrar = conectarActualizacionesDeAmigos(socket);
    let llamadas = 0;
    const salir = suscribirActualizacionDeAmigos(() => {
      llamadas++;
    });
    try {
      socket.emitir(EVENTO_AMIGOS_ACTUALIZADOS, {});
      socket.emitir(EVENTO_AMIGOS_ACTUALIZADOS, {});
      await esperar(160);
      assert.equal(llamadas, 1);
      refrescarAmigos();
      await esperar(160);
      assert.equal(llamadas, 2);
    } finally {
      salir();
      cerrar();
    }
    assert.equal(socket.eventos.size, 0);
    refrescarAmigos();
    await esperar(160);
    assert.equal(llamadas, 2);
  });
});
