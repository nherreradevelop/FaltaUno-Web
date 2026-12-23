import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';

// El cliente HTTP real lee import.meta.env de Vite: acá se usa un doble con la misma forma de ErrorApi
const cliente =
  'data:text/javascript,' +
  encodeURIComponent(`
  export class ErrorApi extends Error {
    constructor(estado, codigo, mensaje) { super(mensaje); this.estado = estado; this.codigo = codigo; }
    esFallaTecnica() { return this.estado === 0 || this.estado >= 500; }
  }
`);
// Los módulos de src importan sin extensión (como los resuelve Vite): se agrega ".ts" al resolverlos acá
registerHooks({
  resolve(specifier, contexto, siguiente) {
    if (specifier === '../api/cliente' && contexto.parentURL?.endsWith('/comun/remocionDeParticipante.ts'))
      return { url: cliente, shortCircuit: true };
    try {
      return siguiente(specifier, contexto);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return siguiente(specifier + '.ts', contexto);
      throw error;
    }
  },
});
const { MENSAJES_REMOCION, motivoParaEnviar, removerConResultado, textoDeInvitadosARemover, tituloDeRemocion } =
  await import('../src/comun/remocionDeParticipante.ts');

const { ErrorApi } = await import(cliente);
const rechaza = (error) => () => Promise.reject(error);

describe('CU31 – remover a un participante en la web', () => {
  it('paso 3: el título nombra al participante', () => {
    assert.equal(tituloDeRemocion('Diego Rodríguez'), '¿Remover a Diego Rodríguez?');
  });

  it('paso 3 y RN4: nombra a los invitados externos que se quitan con él', () => {
    assert.equal(textoDeInvitadosARemover([]), null);
    assert.equal(textoDeInvitadosARemover(['Ana']), 'También se van a quitar sus invitados: Ana.');
    assert.equal(textoDeInvitadosARemover(['Ana', 'Luis', 'Sol']), 'También se van a quitar sus invitados: Ana, Luis y Sol.');
  });

  it('pasos 3 y 4: el motivo es opcional; vacío o con espacios se envía como null', () => {
    assert.equal(motivoParaEnviar(''), null);
    assert.equal(motivoParaEnviar('   '), null);
    assert.equal(motivoParaEnviar('  No vino  '), 'No vino');
  });

  it('FP paso 9: confirma con el nombre y cierra la confirmación', async () => {
    const resultado = await removerConResultado(() => Promise.resolve({}), 'Diego');
    assert.deepEqual(resultado, { tipo: 'removido', mensaje: 'Diego ya no forma parte de la actividad.', cerrar: true });
  });

  it('E1: si ya no forma parte, lo informa y cierra para actualizar la lista', async () => {
    const resultado = await removerConResultado(rechaza(new ErrorApi(409, 'PARTICIPANTE_NO_ENCONTRADO', 'x')), 'Diego');
    assert.deepEqual(resultado, { tipo: 'yaNoParticipa', mensaje: MENSAJES_REMOCION.yaNoParticipa, cerrar: true });
  });

  it('E2: si la actividad ya no admite cambios, lo informa y cierra', async () => {
    const resultado = await removerConResultado(rechaza(new ErrorApi(409, 'ACTIVIDAD_NO_ADMITE_CAMBIOS', 'x')), 'Diego');
    assert.deepEqual(resultado, { tipo: 'noAdmiteCambios', mensaje: MENSAJES_REMOCION.noAdmiteCambios, cerrar: true });
  });

  it('actividad que ya no existe: usa el mensaje de la API y cierra', async () => {
    const resultado = await removerConResultado(
      rechaza(new ErrorApi(404, 'ACTIVIDAD_NO_DISPONIBLE', 'La actividad no está disponible.')),
      'Diego',
    );
    assert.deepEqual(resultado, { tipo: 'noDisponible', mensaje: 'La actividad no está disponible.', cerrar: true });
  });

  it('sesión vencida: cierra sin mensaje propio (el router lleva al login)', async () => {
    const resultado = await removerConResultado(rechaza(new ErrorApi(401, 'SESION_INVALIDA', 'x')), 'Diego');
    assert.deepEqual(resultado, { tipo: 'sesionVencida', cerrar: true });
  });

  it('ER1: sin conexión o error del servidor, queda abierta para reintentar', async () => {
    for (const error of [new ErrorApi(0, 'SIN_CONEXION', 'x'), new ErrorApi(500, 'ERROR_INTERNO', 'x'), new Error('raro')]) {
      const resultado = await removerConResultado(rechaza(error), 'Diego');
      assert.deepEqual(resultado, { tipo: 'falla', mensaje: MENSAJES_REMOCION.falla, cerrar: false });
    }
  });
});
