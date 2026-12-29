import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';

globalThis.pedidosDeActividad = [];
registerHooks({
  resolve(specifier, contexto, siguiente) {
    if (specifier === './cliente')
      return {
        shortCircuit: true,
        url: 'data:text/javascript,export const pedir=async(...args)=>{globalThis.pedidosDeActividad.push(args);return {}};',
      };
    try {
      return siguiente(specifier, contexto);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return siguiente(specifier + '.ts', contexto);
      throw error;
    }
  },
});
const { obtenerChatDeActividad, enviarMensajeDeActividad, unirMensajesDeActividad } = await import('../src/api/chatActividad.ts');
const { conectarActualizacionesChatActividad, suscribirChatActividad } =
  await import('../src/comun/actualizacionesChatActividad.ts');

describe('CU16 – contrato HTTP y recuperación de mensajes', () => {
  it('FP / RNF-10: un reintento conserva texto e identificador de envío', async () => {
    await enviarMensajeDeActividad('actividad', 'Nos vemos a las ocho', 'envio');
    await enviarMensajeDeActividad('actividad', 'Nos vemos a las ocho', 'envio');
    const [uno, dos] = globalThis.pedidosDeActividad.slice(-2);
    assert.deepEqual(uno, dos);
    assert.equal(uno[0], '/api/actividades/actividad/chat/mensajes');
    assert.equal(uno[1].claveIdempotencia, uno[1].cuerpo.idEnvioCliente);
  });
  it('RN3: no pierde mensajes al mezclar páginas, respuesta de envío y aviso en vivo', () => {
    const a = { id: 'a', secuencia: 1, emisor: { nombre: 'Ana' } };
    const b = { id: 'b', secuencia: 2 };
    const c = { id: 'c', secuencia: 3 };
    const mezclados = unirMensajesDeActividad([c, a], [b, { id: 'a', secuencia: 1 }]);
    assert.deepEqual(
      mezclados.map((m) => m.id),
      ['a', 'b', 'c'],
    );
    assert.equal(mezclados[0].emisor.nombre, 'Ana');
  });
  it('FP 3: diferencia historial inicial, anteriores y novedades sin mandar dos cursores', async () => {
    await obtenerChatDeActividad('a');
    await obtenerChatDeActividad('a', { antesDe: 21, despuesDe: 30 });
    await obtenerChatDeActividad('a', { despuesDe: 40 });
    assert.deepEqual(
      globalThis.pedidosDeActividad.slice(-3).map((p) => p[0]),
      ['/api/actividades/a/chat', '/api/actividades/a/chat?antesDe=21', '/api/actividades/a/chat?despuesDe=40'],
    );
  });
});

describe('CU16 RNF-21 – invalidación por sesión y actividad', () => {
  it('actualiza solo el grupo y usuario afectados, y recupera novedades al reconectar', async () => {
    const eventos = new Map();
    const canal = { on: (evento, fn) => eventos.set(evento, fn), off: (evento) => eventos.delete(evento) };
    const cerrar = conectarActualizacionesChatActividad(canal, 'ana');
    const avisos = [];
    const salir = [
      suscribirChatActividad('ana', 'a', () => avisos.push('a')),
      suscribirChatActividad('ana', 'b', () => avisos.push('b')),
      suscribirChatActividad('bruno', 'a', () => avisos.push('bruno')),
    ];
    eventos.get('chatActividad:actualizada')({ actividadId: 'a' });
    eventos.get('chatActividad:actualizada')({ actividadId: 42 });
    await Promise.resolve();
    assert.deepEqual(avisos, ['a']);
    eventos.get('connect')();
    await Promise.resolve();
    assert.deepEqual(avisos, ['a', 'a', 'b']);
    salir.forEach((desuscribir) => desuscribir());
    eventos.get('chatActividad:actualizada')({ actividadId: 'a' });
    await Promise.resolve();
    assert.equal(avisos.length, 3);
    cerrar();
    assert.equal(eventos.size, 0);
  });
});
