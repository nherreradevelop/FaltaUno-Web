import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { atajoDelRango, rangoDelAtajo } from '../src/comun/fechasRapidas.ts';

// Mediodía en Uruguay (UTC-3) para que el día no dependa de la zona de la máquina
const miercoles = new Date('2026-12-16T15:00:00Z');
const sabado = new Date('2026-12-19T15:00:00Z');
const domingo = new Date('2026-12-20T15:00:00Z');

describe('Atajos de fecha de Explorar', () => {
  it('Hoy y Mañana son un solo día', () => {
    assert.deepEqual(rangoDelAtajo('hoy', miercoles), { desde: '2026-12-16', hasta: '2026-12-16' });
    assert.deepEqual(rangoDelAtajo('manana', miercoles), { desde: '2026-12-17', hasta: '2026-12-17' });
  });
  it('Este finde va de sábado a domingo', () => {
    assert.deepEqual(rangoDelAtajo('finde', miercoles), { desde: '2026-12-19', hasta: '2026-12-20' });
    assert.deepEqual(rangoDelAtajo('finde', sabado), { desde: '2026-12-19', hasta: '2026-12-20' });
    assert.deepEqual(rangoDelAtajo('finde', domingo), { desde: '2026-12-20', hasta: '2026-12-20' });
  });
  it('a las 23 h en Uruguay sigue siendo el mismo día aunque en UTC ya sea el siguiente', () => {
    assert.deepEqual(rangoDelAtajo('hoy', new Date('2026-12-17T02:00:00Z')), { desde: '2026-12-16', hasta: '2026-12-16' });
  });
  it('reconoce el atajo de un rango y devuelve null para uno a medida', () => {
    assert.equal(atajoDelRango({ desde: '2026-12-19', hasta: '2026-12-20' }, miercoles), 'finde');
    assert.equal(atajoDelRango({ desde: '2026-12-16', hasta: '2026-12-18' }, miercoles), null);
    assert.equal(atajoDelRango({ desde: '', hasta: '' }, miercoles), null);
  });
});
