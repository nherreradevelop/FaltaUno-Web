import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconoDeporte } from './IconoDeporte';
import type { Deporte, FiltrosDeBusqueda, FranjaHoraria, NivelActividad, OrdenDeBusqueda } from '../api/tipos';
import { atajoDelRango, rangoDelAtajo, type AtajoDeFecha } from '../comun/fechasRapidas';
import { FILTROS_INICIALES } from '../comun/filtrosDeSesion';
import { ETIQUETA_FRANJA, ETIQUETA_NIVEL } from '../paginas/mensajesExplorar';

const NIVELES: NivelActividad[] = ['principiante', 'intermedio', 'avanzado'];
const FRANJAS: FranjaHoraria[] = ['manana', 'tarde', 'noche'];
/** Deportes que se ven como chips; el resto va en "Más deportes". */
const DEPORTES_VISIBLES = 6;

const ETIQUETA_ATAJO: Record<AtajoDeFecha, string> = { hoy: 'Hoy', manana: 'Mañana', finde: 'Este finde' };
const ATAJOS: AtajoDeFecha[] = ['hoy', 'manana', 'finde'];

const ETIQUETA_ORDEN: Record<OrdenDeBusqueda, string> = {
  recomendadas: 'Recomendadas',
  proximas: 'Más próximas',
  cercanas: 'Más cercanas',
};

export interface ErroresDeFiltros {
  hasta?: string;
  cupoMaximo?: string;
}

interface PropsFiltros {
  filtros: FiltrosDeBusqueda;
  errores: ErroresDeFiltros;
  /** null: las opciones no se pudieron cargar (CU08 ER2) o todavía se están cargando. */
  deportes: Deporte[] | null;
  departamentos: string[] | null;
  /** "Más cercanas" necesita la ubicación del usuario (RN1). */
  hayUbicacion: boolean;
  alCambiar: (filtros: FiltrosDeBusqueda) => void;
}

/** Agrega el valor si no estaba o lo quita si estaba (filtros con varios valores, CU08 RN5). */
function alternar<T>(lista: T[], valor: T): T[] {
  return lista.includes(valor) ? lista.filter((elemento) => elemento !== valor) : [...lista, valor];
}

/** "" → null (sin filtro). Cualquier otro texto se convierte en número y se valida en la página. */
function aCupoMaximo(texto: string): number | null {
  return texto === '' ? null : Number(texto);
}

/** "2026-12-19" → "19/12". */
function fechaCorta(fecha: string): string {
  const [, mes, dia] = fecha.split('-');
  return `${dia}/${mes}`;
}

/**
 * CU08 A1 a A6: filtros de Explorar en barra horizontal (rediseño de Explorar). Arriba los deportes; abajo fechas,
 * departamento y "Más filtros" (nivel, franja y cantidad de personas); después, los filtros elegidos y el orden.
 * Cada cambio se informa a la página, que actualiza la lista.
 */
export function FiltrosDeActividades({ filtros, errores, deportes, departamentos, hayUbicacion, alCambiar }: PropsFiltros) {
  const avisoSinUbicacion = filtros.orden === 'cercanas' && !hayUbicacion;

  function cambiar(cambios: Partial<FiltrosDeBusqueda>) {
    alCambiar({ ...filtros, ...cambios });
  }

  return (
    <section className="filtros" aria-label="Filtros">
      {/* A1 */}
      {deportes && (
        <FilaDeDeportes deportes={deportes} elegidos={filtros.deportes} alCambiar={(ids) => cambiar({ deportes: ids })} />
      )}

      <div className="filtros__fila">
        {/* A2 */}
        <AtajosDeFecha filtros={filtros} error={errores.hasta} alCambiar={cambiar} />
        <span className="filtros__separador" aria-hidden="true" />
        {/* A5 */}
        {departamentos && (
          <SelectorDeDepartamentos
            departamentos={departamentos}
            elegidos={filtros.departamentos}
            alCambiar={(elegidos) => cambiar({ departamentos: elegidos })}
          />
        )}
        <span className="filtros__empuje" />
        {/* A3, A4 y A6 */}
        <MasFiltros filtros={filtros} errores={errores} alCambiar={cambiar} />
      </div>

      <div className="filtros__fila filtros__fila--resumen">
        <FiltrosElegidos filtros={filtros} deportes={deportes} alCambiar={alCambiar} />
        <span className="filtros__empuje" />
        <label className="filtros__orden">
          Ordenar por
          <select
            value={filtros.orden ?? 'recomendadas'}
            aria-describedby={avisoSinUbicacion ? 'aviso-orden' : undefined}
            onChange={(evento) => cambiar({ orden: evento.target.value as OrdenDeBusqueda })}
          >
            {(Object.keys(ETIQUETA_ORDEN) as OrdenDeBusqueda[]).map((orden) => (
              <option key={orden} value={orden}>
                {ETIQUETA_ORDEN[orden]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {/* Sin ubicación, la API ordena por fecha (RN1) */}
      {avisoSinUbicacion && (
        <p id="aviso-orden" className="texto-suave filtros__aviso">
          Para ordenar por cercanía, permití el acceso a tu ubicación. Mientras tanto se ordenan por fecha.
        </p>
      )}
    </section>
  );
}

/** Campo de búsqueda por nombre o lugar; va junto al título de la página. */
export function CampoDeBusqueda({ texto, alCambiar }: { texto: string; alCambiar: (texto: string) => void }) {
  return (
    <label className="busqueda">
      <span className="sr-only">Buscar por nombre o lugar</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="search"
        placeholder="Buscar por nombre o lugar"
        value={texto}
        onChange={(evento) => alCambiar(evento.target.value)}
      />
    </label>
  );
}

function FilaDeDeportes({
  deportes,
  elegidos,
  alCambiar,
}: {
  deportes: Deporte[];
  elegidos: number[];
  alCambiar: (elegidos: number[]) => void;
}) {
  const visibles = deportes.slice(0, DEPORTES_VISIBLES);
  const otros = deportes.slice(DEPORTES_VISIBLES);
  const otrosElegidos = otros.filter((deporte) => elegidos.includes(deporte.id)).length;
  return (
    <div className="filtros__fila" role="group" aria-label="Deporte">
      <button type="button" className="chip" aria-pressed={elegidos.length === 0} onClick={() => alCambiar([])}>
        Todos
      </button>
      {visibles.map((deporte) => (
        <button
          key={deporte.id}
          type="button"
          className="chip"
          aria-pressed={elegidos.includes(deporte.id)}
          onClick={() => alCambiar(alternar(elegidos, deporte.id))}
        >
          <IconoDeporte clave={deporte.icono} />
          {deporte.nombre}
        </button>
      ))}
      {otros.length > 0 && (
        <Desplegable etiqueta={otrosElegidos > 0 ? `Más deportes · ${otrosElegidos}` : 'Más deportes'} activo={otrosElegidos > 0}>
          {otros.map((deporte) => (
            <label key={deporte.id} className="opcion">
              <input
                type="checkbox"
                checked={elegidos.includes(deporte.id)}
                onChange={() => alCambiar(alternar(elegidos, deporte.id))}
              />
              {deporte.nombre}
            </label>
          ))}
        </Desplegable>
      )}
    </div>
  );
}

function AtajosDeFecha({
  filtros,
  error,
  alCambiar,
}: {
  filtros: FiltrosDeBusqueda;
  error?: string;
  alCambiar: (cambios: Partial<FiltrosDeBusqueda>) => void;
}) {
  const atajoElegido = atajoDelRango({ desde: filtros.desde, hasta: filtros.hasta });
  const hayRangoAMedida = atajoElegido === null && (filtros.desde !== '' || filtros.hasta !== '');

  function elegirAtajo(atajo: AtajoDeFecha) {
    // Tocar el atajo elegido lo saca
    if (atajo === atajoElegido) alCambiar({ desde: '', hasta: '' });
    else alCambiar(rangoDelAtajo(atajo));
  }

  return (
    <div className="filtros__grupo-en-linea" role="group" aria-label="Fechas">
      {ATAJOS.map((atajo) => (
        <button
          key={atajo}
          type="button"
          className="chip"
          aria-pressed={atajo === atajoElegido}
          onClick={() => elegirAtajo(atajo)}
        >
          {ETIQUETA_ATAJO[atajo]}
        </button>
      ))}
      <Desplegable etiqueta="Elegir fechas" activo={hayRangoAMedida}>
        <div className="filtros__fechas">
          <label className="filtros__fecha">
            <span>Desde</span>
            <input type="date" value={filtros.desde} onChange={(evento) => alCambiar({ desde: evento.target.value })} />
          </label>
          <label className="filtros__fecha">
            <span>Hasta</span>
            <input
              type="date"
              value={filtros.hasta}
              min={filtros.desde || undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'error-hasta' : undefined}
              onChange={(evento) => alCambiar({ hasta: evento.target.value })}
            />
          </label>
        </div>
        {error && (
          <p id="error-hasta" className="campo__error">
            {error}
          </p>
        )}
      </Desplegable>
    </div>
  );
}

/** "Todo el país" sin elegir; un departamento por su nombre; varios, cuántos. */
function etiquetaDeDepartamentos(elegidos: string[]): string {
  if (elegidos.length === 0) return 'Todo el país';
  if (elegidos.length === 1) return elegidos[0];
  return `${elegidos.length} departamentos`;
}

function SelectorDeDepartamentos({
  departamentos,
  elegidos,
  alCambiar,
}: {
  departamentos: string[];
  elegidos: string[];
  alCambiar: (elegidos: string[]) => void;
}) {
  return (
    <Desplegable etiqueta={etiquetaDeDepartamentos(elegidos)} activo={elegidos.length > 0} icono={<IconoUbicacion />}>
      <div className="filtros__departamentos">
        {departamentos.map((departamento) => (
          <label key={departamento} className="opcion">
            <input
              type="checkbox"
              checked={elegidos.includes(departamento)}
              onChange={() => alCambiar(alternar(elegidos, departamento))}
            />
            {departamento}
          </label>
        ))}
      </div>
    </Desplegable>
  );
}

function cantidadEnMasFiltros(filtros: FiltrosDeBusqueda): number {
  return filtros.niveles.length + filtros.franjas.length + (filtros.cupoMaximo !== null ? 1 : 0);
}

function MasFiltros({
  filtros,
  errores,
  alCambiar,
}: {
  filtros: FiltrosDeBusqueda;
  errores: ErroresDeFiltros;
  alCambiar: (cambios: Partial<FiltrosDeBusqueda>) => void;
}) {
  const cantidad = cantidadEnMasFiltros(filtros);
  return (
    <Desplegable
      etiqueta={cantidad > 0 ? `Más filtros · ${cantidad}` : 'Más filtros'}
      activo={cantidad > 0}
      icono={<IconoFiltros />}
      alinearALaDerecha
    >
      {/* A6 */}
      <fieldset className="filtros__grupo">
        <legend>Nivel</legend>
        <div className="filtros__chips">
          {NIVELES.map((nivel) => (
            <button
              key={nivel}
              type="button"
              className="chip"
              aria-pressed={filtros.niveles.includes(nivel)}
              onClick={() => alCambiar({ niveles: alternar(filtros.niveles, nivel) })}
            >
              {ETIQUETA_NIVEL[nivel]}
            </button>
          ))}
        </div>
      </fieldset>
      {/* A4 */}
      <fieldset className="filtros__grupo">
        <legend>Franja horaria</legend>
        <div className="filtros__chips">
          {FRANJAS.map((franja) => (
            <button
              key={franja}
              type="button"
              className="chip"
              aria-pressed={filtros.franjas.includes(franja)}
              onClick={() => alCambiar({ franjas: alternar(filtros.franjas, franja) })}
            >
              {ETIQUETA_FRANJA[franja]}
            </button>
          ))}
        </div>
      </fieldset>
      {/* A3 */}
      <div className="filtros__grupo campo">
        <label htmlFor="cupo-maximo">Máximo de personas</label>
        <input
          id="cupo-maximo"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          placeholder="Sin límite"
          value={filtros.cupoMaximo ?? ''}
          aria-invalid={errores.cupoMaximo ? true : undefined}
          aria-describedby={errores.cupoMaximo ? 'error-cupo-maximo' : undefined}
          onChange={(evento) => alCambiar({ cupoMaximo: aCupoMaximo(evento.target.value) })}
        />
        {errores.cupoMaximo && (
          <p id="error-cupo-maximo" className="campo__error">
            {errores.cupoMaximo}
          </p>
        )}
      </div>
    </Desplegable>
  );
}

interface FiltroElegido {
  clave: string;
  texto: string;
  quitar: Partial<FiltrosDeBusqueda>;
}

/** Cada filtro aplicado, para verlo de un vistazo y poder sacarlo sin abrir su menú. */
function filtrosElegidos(filtros: FiltrosDeBusqueda, deportes: Deporte[] | null): FiltroElegido[] {
  const elegidos: FiltroElegido[] = [];
  for (const id of filtros.deportes) {
    const nombre = deportes?.find((deporte) => deporte.id === id)?.nombre;
    if (nombre) elegidos.push({ clave: `deporte-${id}`, texto: nombre, quitar: { deportes: alternar(filtros.deportes, id) } });
  }
  if (filtros.desde || filtros.hasta) {
    const atajo = atajoDelRango({ desde: filtros.desde, hasta: filtros.hasta });
    const rango = `${filtros.desde ? fechaCorta(filtros.desde) : '…'} – ${filtros.hasta ? fechaCorta(filtros.hasta) : '…'}`;
    elegidos.push({ clave: 'fechas', texto: atajo ? ETIQUETA_ATAJO[atajo] : rango, quitar: { desde: '', hasta: '' } });
  }
  for (const departamento of filtros.departamentos) {
    elegidos.push({
      clave: `departamento-${departamento}`,
      texto: departamento,
      quitar: { departamentos: alternar(filtros.departamentos, departamento) },
    });
  }
  for (const nivel of filtros.niveles) {
    elegidos.push({
      clave: `nivel-${nivel}`,
      texto: ETIQUETA_NIVEL[nivel],
      quitar: { niveles: alternar(filtros.niveles, nivel) },
    });
  }
  for (const franja of filtros.franjas) {
    elegidos.push({
      clave: `franja-${franja}`,
      texto: ETIQUETA_FRANJA[franja],
      quitar: { franjas: alternar(filtros.franjas, franja) },
    });
  }
  if (filtros.cupoMaximo !== null) {
    elegidos.push({ clave: 'cupo', texto: `Hasta ${filtros.cupoMaximo} personas`, quitar: { cupoMaximo: null } });
  }
  if (filtros.texto?.trim()) {
    elegidos.push({ clave: 'texto', texto: `"${filtros.texto.trim()}"`, quitar: { texto: '' } });
  }
  return elegidos;
}

function FiltrosElegidos({
  filtros,
  deportes,
  alCambiar,
}: {
  filtros: FiltrosDeBusqueda;
  deportes: Deporte[] | null;
  alCambiar: (filtros: FiltrosDeBusqueda) => void;
}) {
  const elegidos = filtrosElegidos(filtros, deportes);
  if (elegidos.length === 0) {
    return <p className="texto-suave filtros__sin-filtros">Sin filtros: se muestran todas las actividades.</p>;
  }
  return (
    <ul className="filtros__elegidos" aria-label="Filtros aplicados">
      {elegidos.map((elegido) => (
        <li key={elegido.clave}>
          <button
            type="button"
            className="filtro-elegido"
            aria-label={`Quitar ${elegido.texto}`}
            onClick={() => alCambiar({ ...filtros, ...elegido.quitar })}
          >
            {elegido.texto}
            <span aria-hidden="true">✕</span>
          </button>
        </li>
      ))}
      <li>
        {/* Limpia los filtros; el orden elegido se mantiene */}
        <button type="button" className="boton-enlace" onClick={() => alCambiar({ ...FILTROS_INICIALES, orden: filtros.orden })}>
          Limpiar
        </button>
      </li>
    </ul>
  );
}

/**
 * Botón que abre un panel con más opciones debajo. Se cierra con Escape o tocando afuera;
 * los dos escuchadores se sacan al cerrarse o desmontarse.
 */
function Desplegable({
  etiqueta,
  activo,
  icono,
  alinearALaDerecha = false,
  children,
}: {
  etiqueta: string;
  activo: boolean;
  icono?: ReactNode;
  alinearALaDerecha?: boolean;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function alTocarAfuera(evento: MouseEvent) {
      if (contenedor.current && !contenedor.current.contains(evento.target as Node)) setAbierto(false);
    }
    function alApretarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setAbierto(false);
    }
    document.addEventListener('mousedown', alTocarAfuera);
    document.addEventListener('keydown', alApretarTecla);
    return () => {
      document.removeEventListener('mousedown', alTocarAfuera);
      document.removeEventListener('keydown', alApretarTecla);
    };
  }, [abierto]);

  const clasePanel = alinearALaDerecha ? 'desplegable__panel desplegable__panel--derecha' : 'desplegable__panel';
  return (
    <div className="desplegable" ref={contenedor}>
      <button
        type="button"
        className="chip chip--desplegable"
        aria-expanded={abierto}
        data-activo={activo || undefined}
        onClick={() => setAbierto((anterior) => !anterior)}
      >
        {icono}
        {etiqueta}
        <span aria-hidden="true">▾</span>
      </button>
      {abierto && (
        <div className={clasePanel} role="group" aria-label={etiqueta}>
          {children}
        </div>
      )}
    </div>
  );
}

function IconoUbicacion() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function IconoFiltros() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}
