import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { setTimeout as esperar } from 'node:timers/promises';

globalThis.pedidosChat = [];
registerHooks({
  resolve(specifier, contexto, siguiente) {
    if (specifier === './cliente')
      return {
        shortCircuit: true,
        url: 'data:text/javascript,export const pedir=async(...args)=>{globalThis.pedidosChat.push(args);return {}};',
      };
    try {
      return siguiente(specifier, contexto);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return siguiente(specifier + '.ts', contexto);
      throw error;
    }
  },
});
const { unirMensajes, obtenerMensajes, enviarMensaje } = await import('../src/api/mensajeria.ts');
const { conectarActualizacionesMensajeria, suscribirMensajeria, refrescarMensajeria } =
  await import('../src/comun/actualizacionesMensajeria.ts');
const { guardarBorrador, obtenerBorrador, limpiarBorradores } = await import('../src/mensajeria/borradores.ts');

describe('CU07 – contrato y recuperación de los clientes', () => {
  it('respuesta HTTP y evento repetido no duplican mensajes; vence exactamente en su fecha', () => {
    const mensaje = { id: 'uno', secuencia: 1, venceEn: '2027-02-28T12:00:00Z' };
    assert.equal(unirMensajes([mensaje], [mensaje], Date.parse('2027-02-28T11:59:59Z')).length, 1);
    assert.equal(unirMensajes([mensaje], [], Date.parse(mensaje.venceEn)).length, 0);
  });
  it('recupera páginas posteriores y conserva el mismo identificador en el reintento', async () => {
    globalThis.pedidosChat = [];
    await obtenerMensajes('chat', { despuesDe: 20 });
    await enviarMensaje('bruno', 'Hola', 'envio-unico');
    await enviarMensaje('bruno', 'Hola', 'envio-unico');
    assert.match(globalThis.pedidosChat[0][0], /despuesDe=20/);
    assert.deepEqual(globalThis.pedidosChat[1], globalThis.pedidosChat[2]);
  });
  it('el borrador y el identificador de un envío incierto sobreviven a la navegación y se borran al cerrar sesión', () => {
    guardarBorrador('sesion:chat', { texto: 'Hola', pendiente: { contenido: 'Hola', id: 'envio-unico' } });
    assert.equal(obtenerBorrador('sesion:chat').pendiente.id, 'envio-unico');
    assert.equal(obtenerBorrador('otra-sesion:chat').texto, '');
    limpiarBorradores();
    assert.equal(obtenerBorrador('sesion:chat').texto, '');
  });
  it('agrupa avisos, aísla cuentas y recupera al reconectar; libera listeners y temporizadores', async () => {
    const eventos = new Map();
    const canal = { on: (nombre, fn) => eventos.set(nombre, fn), off: (nombre) => eventos.delete(nombre) };
    const salir = conectarActualizacionesMensajeria(canal, 'ana');
    let ana = 0,
      bruno = 0;
    const a = suscribirMensajeria('ana', () => ana++),
      b = suscribirMensajeria('bruno', () => bruno++);
    eventos.get('mensajeria:actualizada')();
    eventos.get('connect')();
    await esperar(130);
    assert.equal(ana, 1);
    assert.equal(bruno, 0);
    refrescarMensajeria('ana');
    a();
    b();
    salir();
    await esperar(130);
    assert.equal(ana, 1);
    assert.equal(eventos.size, 0);
  });
});
