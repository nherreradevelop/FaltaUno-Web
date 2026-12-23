import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { TextEncoder } from 'node:util';
import { describe, it } from 'node:test';

const { sha256Hex } = await import('../src/comun/sha256.ts');

async function sha256DelNavegador(texto) {
  const bytes = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Buffer.from(bytes).toString('hex');
}

describe('CU37 – huella de la sesión sin crypto.subtle (web por HTTP)', () => {
  it('da lo mismo que crypto.subtle para textos de distintos largos, incluidos los bordes de bloque', async () => {
    const textos = ['', 'abc', 'ñandú ☀', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'x'.repeat(1000)];
    for (const texto of textos) assert.equal(sha256Hex(texto), await sha256DelNavegador(texto), `largo ${texto.length}`);
  });

  it('coincide con el valor conocido de "abc" (FIPS 180-4)', () => {
    assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('para un token de sesión real, igual al de crypto.subtle', async () => {
    const token = '2f6c0f0e-6a1b-4d0f-9d55-7a3f1b2c9e10.' + 'k'.repeat(64);
    assert.equal(sha256Hex(token), await sha256DelNavegador(token));
  });
});
