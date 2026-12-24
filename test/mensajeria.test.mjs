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
const { conectarActualizacionesMensajeria, suscribirConversacionesActualizadas, suscribirMensajeria, refrescarMensajeria } =
  await import('../src/comun/actualizacionesMensajeria.ts');
const { guardarBorrador, obtenerBorrador, limpiarBorradores } = await import('../src/mensajeria/borradores.ts');

const {
  clasificarFalloDeEnvio,
  debeMostrarContador,
  etiquetaDelDia,
  fechaDeConversacion,
  filasDeMensajes,
  MENSAJE_FALLO_DE_ENVIO,
  resumenDelMensaje,
} = await import('../src/mensajeria/presentacion.ts');

const { mensajeParaAvisar } = await import('../src/mensajeria/criterioDeAviso.ts');

describe('CU07 FP paso 7 – aviso de un mensaje nuevo en otra pantalla', () => {
  const ahora = Date.parse('2026-12-23T23:00:00Z');
  const mensaje = { id: 'm1', esPropio: false, contenido: 'Hola', enviadoEn: '2026-12-23T22:59:55Z' };
  const chat = (cambios = {}, sinLeer = true) => ({ sinLeer, ultimoMensaje: { ...mensaje, ...cambios } });

  it('avisa un mensaje ajeno, sin leer y recién llegado, una sola vez', () => {
    assert.equal(mensajeParaAvisar(chat(), new Set(), ahora)?.id, 'm1');
    assert.equal(mensajeParaAvisar(chat(), new Set(['m1']), ahora), null);
  });
  it('no avisa mensajes propios, ya leídos o viejos, ni conversaciones sin mensajes', () => {
    assert.equal(mensajeParaAvisar(chat({ esPropio: true }), new Set(), ahora), null);
    assert.equal(mensajeParaAvisar(chat({}, false), new Set(), ahora), null);
    assert.equal(mensajeParaAvisar(chat({ enviadoEn: '2026-12-23T22:00:00Z' }), new Set(), ahora), null);
    assert.equal(mensajeParaAvisar({ sinLeer: false, ultimoMensaje: null }, new Set(), ahora), null);
  });
  it('recibe el id de la conversación solo para su usuario y deja de recibirlo al desuscribir', async () => {
    const eventos = new Map();
    const canal = { on: (nombre, fn) => eventos.set(nombre, fn), off: (nombre) => eventos.delete(nombre) };
    const salir = conectarActualizacionesMensajeria(canal, 'ana');
    const recibidos = [];
    const desuscribirAna = suscribirConversacionesActualizadas('ana', (id) => void recibidos.push(`ana:${id}`));
    const desuscribirBruno = suscribirConversacionesActualizadas('bruno', (id) => void recibidos.push(`bruno:${id}`));
    eventos.get('mensajeria:actualizada')({ conversacionId: 'c1' });
    eventos.get('mensajeria:actualizada')(); // sin datos: se refresca, pero no hay qué avisar
    await esperar(5);
    desuscribirAna();
    eventos.get('mensajeria:actualizada')({ conversacionId: 'c2' });
    await esperar(5);
    assert.deepEqual(recibidos, ['ana:c1']);
    desuscribirBruno();
    salir();
  });
});

describe('CU07 – cómo se muestran los mensajes', () => {
  // Miércoles 23 de diciembre de 2026, 20:00 en Uruguay
  const ahora = new Date('2026-12-23T23:00:00Z');
  const mensaje = (id, enviadoEn, esPropio) => ({ id, enviadoEn, esPropio, contenido: id });

  it('la fecha de la lista es corta y usa el calendario de Uruguay', () => {
    assert.equal(fechaDeConversacion('2026-12-23T21:42:00Z', ahora), '18:42');
    assert.equal(fechaDeConversacion('2026-12-23T02:30:00Z', ahora), 'Ayer'); // 23:30 del 22 en Uruguay
    assert.equal(fechaDeConversacion('2026-12-21T15:00:00Z', ahora), 'Lunes');
    assert.equal(fechaDeConversacion('2026-12-16T15:00:00Z', ahora), '16 dic'); // hace justo una semana
  });
  it('los separadores dicen Hoy, Ayer o el día completo', () => {
    assert.equal(etiquetaDelDia('2026-12-23T15:00:00Z', ahora), 'Hoy');
    assert.equal(etiquetaDelDia('2026-12-22T15:00:00Z', ahora), 'Ayer');
    assert.equal(etiquetaDelDia('2026-12-21T15:00:00Z', ahora), 'Lunes 21 de diciembre');
  });
  it('un separador por día y la hora solo al cerrar cada tanda de la misma persona', () => {
    const filas = filasDeMensajes(
      [
        mensaje('a', '2026-12-22T15:00:00Z', false),
        mensaje('b', '2026-12-23T15:00:00Z', false),
        mensaje('c', '2026-12-23T15:01:00Z', false),
        mensaje('d', '2026-12-23T15:02:00Z', true),
      ],
      ahora,
    );
    assert.deepEqual(
      filas.map(({ separador }) => separador),
      ['Ayer', 'Hoy', null, null],
    );
    assert.deepEqual(
      filas.map(({ cierraTanda }) => cierraTanda),
      [true, false, true, true],
    );
  });
  it('el resumen distingue los mensajes propios y el contador aparece cerca del máximo', () => {
    assert.equal(resumenDelMensaje(mensaje('hola', '', true)), 'Vos: hola');
    assert.equal(resumenDelMensaje(mensaje('hola', '', false)), 'hola');
    assert.equal(resumenDelMensaje(null), '');
    assert.equal(debeMostrarContador(2000, 2200), false);
    assert.equal(debeMostrarContador(2001, 2200), true);
  });
  it('ER1: una falla técnica se puede reintentar; un rechazo de la API muestra su motivo', () => {
    const errorApi = (estado, texto) => Object.assign(new Error(texto), { estado });
    for (const error of [errorApi(500, 'x'), errorApi(0, 'x'), new Error('x')])
      assert.deepEqual(clasificarFalloDeEnvio(error), { mensaje: MENSAJE_FALLO_DE_ENVIO, sePuedeReintentar: true });
    assert.deepEqual(clasificarFalloDeEnvio(errorApi(403, 'No admite mensajes.')), {
      mensaje: 'No admite mensajes.',
      sePuedeReintentar: false,
    });
  });
});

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
