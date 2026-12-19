import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { registerHooks } from 'node:module';

const cliente =
  'data:text/javascript,' +
  encodeURIComponent(`
  export class ErrorApi extends Error {
    constructor(estado, codigo, mensaje) { super(mensaje); this.estado=estado; this.codigo=codigo; }
  }
`);
registerHooks({
  resolve(specifier, contexto, siguiente) {
    if (specifier === '../api/cliente' && contexto.parentURL?.endsWith('/comun/silencioDeActividad.ts'))
      return { url: cliente, shortCircuit: true };
    return siguiente(specifier, contexto);
  },
});
const { ErrorApi } = await import(cliente);
const { cambiarSilencioConVerificacion, MENSAJES_SILENCIO } = await import('../src/comun/silencioDeActividad.ts');

const sinConexion = () => new ErrorApi(0, 'SIN_CONEXION', 'Sin conexión');

function dependencias({ guardar, guardada = null, consultaFalla = false }) {
  const consultas = [];
  return {
    consultas,
    guardar,
    consultarGuardada: async () => {
      consultas.push(true);
      if (consultaFalla) throw sinConexion();
      return guardada;
    },
  };
}

describe('CU20 – Silenciar actividad (mobile)', () => {
  it('FP paso 7: confirma con el valor que devolvió la API', async () => {
    const deps = dependencias({ guardar: async (valor) => ({ silenciada: valor }) });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), { tipo: 'confirmado', silenciada: true });
    assert.equal(deps.consultas.length, 0);
  });

  it('A1 paso 4: reactivar confirma silenciada false', async () => {
    const deps = dependencias({ guardar: async (valor) => ({ silenciada: valor }) });
    assert.deepEqual(await cambiarSilencioConVerificacion(false, deps), { tipo: 'confirmado', silenciada: false });
  });

  it('E2: actividad no disponible → vuelve con el mensaje de la API', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw new ErrorApi(404, 'ACTIVIDAD_NO_DISPONIBLE', 'La actividad no está disponible.');
      },
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), {
      tipo: 'noDisponible',
      mensaje: 'La actividad no está disponible.',
    });
  });

  it('E1: sesión vencida no consulta ni afirma nada', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw new ErrorApi(401, 'SESION_INVALIDA', 'Sesión vencida');
      },
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), { tipo: 'sesionVencida' });
    assert.equal(deps.consultas.length, 0);
  });

  it('ER2: si el backend confirma que falló, se conserva lo anterior y se informa', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw new ErrorApi(500, 'ERROR_INTERNO', 'No pudimos completar la operación.');
      },
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), {
      tipo: 'rechazado',
      mensaje: 'No pudimos completar la operación.',
    });
    assert.equal(deps.consultas.length, 0);
  });

  it('ER2: se perdió la respuesta pero el cambio ya estaba aplicado → muestra el estado confirmado', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw sinConexion();
      },
      guardada: true,
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), { tipo: 'confirmado', silenciada: true });
    assert.equal(deps.consultas.length, 1);
  });

  it('ER2: se perdió la respuesta y no se aplicó → muestra lo guardado y permite volver a pedirlo', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw sinConexion();
      },
      guardada: false,
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), { tipo: 'noAplicado', silenciada: false });
  });

  it('ER2: sin poder consultar, no se afirma que esté silenciada ni reactivada', async () => {
    const deps = dependencias({
      guardar: async () => {
        throw sinConexion();
      },
      consultaFalla: true,
    });
    assert.deepEqual(await cambiarSilencioConVerificacion(true, deps), { tipo: 'sinConfirmar' });
  });

  it('textos acordados con el equipo', () => {
    assert.equal(MENSAJES_SILENCIO.silenciada, 'Silenciaste esta actividad. No vas a recibir notificaciones.');
    assert.equal(MENSAJES_SILENCIO.reactivada, 'Reactivaste las notificaciones de esta actividad.');
  });
});
