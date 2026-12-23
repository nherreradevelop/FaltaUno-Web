/**
 * SHA-256 en JavaScript, para cuando el navegador no ofrece crypto.subtle.
 * crypto.subtle solo existe en páginas seguras (HTTPS o localhost); el servidor de pruebas se usa por HTTP
 * (http://faltauno.lan), y ahí sin esto no se podía iniciar sesión (CU37: huella de la sesión).
 * Da el mismo resultado que crypto.subtle.digest('SHA-256', ...), en hexadecimal.
 */

/** Primeros 32 bits de las partes fraccionarias de las raíces cúbicas de los primeros 64 primos (FIPS 180-4). */
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** Valores iniciales: primeros 32 bits de las partes fraccionarias de las raíces cuadradas de los primeros 8 primos. */
const VALORES_INICIALES = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

function rotarDerecha(valor: number, bits: number): number {
  return (valor >>> bits) | (valor << (32 - bits));
}

/** Mensaje + 0x80 + ceros + largo en bits (64 bits), hasta completar bloques de 64 bytes. */
function completarMensaje(datos: Uint8Array): Uint8Array {
  const largoCompleto = Math.ceil((datos.length + 9) / 64) * 64;
  const completo = new Uint8Array(largoCompleto);
  completo.set(datos);
  completo[datos.length] = 0x80;
  const vista = new DataView(completo.buffer);
  const bits = datos.length * 8;
  vista.setUint32(largoCompleto - 8, Math.floor(bits / 2 ** 32));
  vista.setUint32(largoCompleto - 4, bits >>> 0);
  return completo;
}

/** Procesa un bloque de 64 bytes y actualiza el estado. */
function procesarBloque(estado: number[], vista: DataView, inicio: number, w: Uint32Array): void {
  for (let t = 0; t < 16; t++) w[t] = vista.getUint32(inicio + t * 4);
  for (let t = 16; t < 64; t++) {
    const s0 = rotarDerecha(w[t - 15], 7) ^ rotarDerecha(w[t - 15], 18) ^ (w[t - 15] >>> 3);
    const s1 = rotarDerecha(w[t - 2], 17) ^ rotarDerecha(w[t - 2], 19) ^ (w[t - 2] >>> 10);
    w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
  }

  let [a, b, c, d, e, f, g, h] = estado;
  for (let t = 0; t < 64; t++) {
    const sumaE = rotarDerecha(e, 6) ^ rotarDerecha(e, 11) ^ rotarDerecha(e, 25);
    const eleccion = (e & f) ^ (~e & g);
    const temporal1 = (h + sumaE + eleccion + K[t] + w[t]) >>> 0;
    const sumaA = rotarDerecha(a, 2) ^ rotarDerecha(a, 13) ^ rotarDerecha(a, 22);
    const mayoria = (a & b) ^ (a & c) ^ (b & c);
    const temporal2 = (sumaA + mayoria) >>> 0;
    h = g;
    g = f;
    f = e;
    e = (d + temporal1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (temporal1 + temporal2) >>> 0;
  }
  const resultado = [a, b, c, d, e, f, g, h];
  for (let i = 0; i < 8; i++) estado[i] = (estado[i] + resultado[i]) >>> 0;
}

/** SHA-256 del texto (UTF-8), en hexadecimal. */
export function sha256Hex(texto: string): string {
  const mensaje = completarMensaje(new TextEncoder().encode(texto));
  const vista = new DataView(mensaje.buffer);
  const estado = [...VALORES_INICIALES];
  const w = new Uint32Array(64);
  for (let inicio = 0; inicio < mensaje.length; inicio += 64) procesarBloque(estado, vista, inicio, w);
  return estado.map((palabra) => palabra.toString(16).padStart(8, '0')).join('');
}
