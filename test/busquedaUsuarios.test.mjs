import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const {
  alternarDeporte,
  deportesATexto,
  deportesDesdeTexto,
  errorDelTextoDeBusqueda,
  etiquetaDeRelacion,
  MENSAJES_BUSQUEDA,
  mensajeSinResultados,
  textoDeDeportes,
} = await import('../src/paginas/mensajesBusquedaUsuarios.ts');

describe('CU30 – Buscar usuarios', () => {
  it('FP paso 5: con menos de 2 letras (sin contar espacios) avisa y no se busca', () => {
    assert.equal(errorDelTextoDeBusqueda(''), MENSAJES_BUSQUEDA.textoCorto);
    assert.equal(errorDelTextoDeBusqueda('  a  '), MENSAJES_BUSQUEDA.textoCorto);
    assert.equal(errorDelTextoDeBusqueda('an'), null);
    assert.equal(errorDelTextoDeBusqueda(' Ana Pérez '), null);
  });

  it('FP paso 7: indica si ya son amigos o si hay una solicitud pendiente; sin relación no muestra nada', () => {
    assert.equal(etiquetaDeRelacion('amigos'), 'Amigos');
    assert.equal(etiquetaDeRelacion('solicitudEnviada'), 'Solicitud enviada');
    assert.equal(etiquetaDeRelacion('solicitudRecibida'), 'Quiere ser tu amigo');
    assert.equal(etiquetaDeRelacion('ninguna'), null);
  });

  it('FP paso 7: los deportes van en una línea', () => {
    assert.equal(textoDeDeportes([{ nombre: 'Surf' }, { nombre: 'Trekking' }]), 'Surf · Trekking');
    assert.equal(textoDeDeportes([]), '');
  });

  it('A1: los deportes elegidos se leen y se escriben como "1,3", ordenados y sin repetir', () => {
    assert.deepEqual(deportesDesdeTexto('3,1,3, x ,0,-2'), [1, 3]);
    assert.deepEqual(deportesDesdeTexto(null), []);
    assert.equal(deportesATexto([3, 1]), '1,3');
    assert.deepEqual(alternarDeporte([1, 3], 2), [1, 2, 3]);
    assert.deepEqual(alternarDeporte([1, 2, 3], 2), [1, 3]);
  });

  it('E1: el aviso sin resultados aclara cuando hay deportes elegidos', () => {
    assert.equal(mensajeSinResultados(false), MENSAJES_BUSQUEDA.sinResultados);
    assert.equal(mensajeSinResultados(true), MENSAJES_BUSQUEDA.sinResultadosConFiltro);
  });
});
