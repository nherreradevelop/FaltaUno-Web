import { Link } from 'react-router';
import type { ActividadPropia } from '../api/tipos';
import { esHoyEnUruguay, formatearFechaHoraCorta } from '../comun/formato';
import { MENSAJE_SIN_INICIADAS, MENSAJE_SIN_PROXIMAS } from '../comun/misActividades';
import { useMisActividades } from '../comun/useMisActividades';
import { LugaresDeActividad } from '../componentes/CuposDeActividad';
import { CabeceraDeTarjeta, FechaYLugar } from '../componentes/DatosDeActividad';
import { EsqueletoDeActividades } from '../componentes/EsqueletoDeActividades';

type ListaDeMisActividades = ReturnType<typeof useMisActividades>;

/**
 * CU14 y CU42: actividades propias (como organizador o participante), separadas en "Próximas actividades"
 * (programadas) arriba e "Actividades iniciadas" abajo. Cada tarjeta muestra los cupos como en Explorar.
 */
export function MisActividadesPage() {
  const proximas = useMisActividades('programada');
  const iniciadas = useMisActividades('iniciada');
  const cargando = proximas.cargando || iniciadas.cargando;

  function actualizarTodo() {
    proximas.actualizar();
    iniciadas.actualizar();
  }

  return (
    <main className="mis-actividades">
      <div className="mis-actividades__encabezado">
        <div>
          <h1>Mis actividades</h1>
          <p className="texto-suave">Actividades programadas e iniciadas en las que participás.</p>
        </div>
        <button type="button" className="boton-secundario" disabled={cargando} aria-busy={cargando} onClick={actualizarTodo}>
          Actualizar
        </button>
      </div>
      <SeccionDeMisActividades
        idTitulo="titulo-proximas"
        titulo="Próximas actividades"
        mensajeVacio={MENSAJE_SIN_PROXIMAS}
        lista={proximas}
      />
      <SeccionDeMisActividades
        idTitulo="titulo-iniciadas"
        titulo="Actividades iniciadas"
        mensajeVacio={MENSAJE_SIN_INICIADAS}
        lista={iniciadas}
      />
      {/* Pendiente: CU14 A1–A3 (historial, canceladas e invitaciones). */}
    </main>
  );
}

interface PropsSeccion {
  idTitulo: string;
  titulo: string;
  mensajeVacio: string;
  lista: ListaDeMisActividades;
}

function SeccionDeMisActividades({ idTitulo, titulo, mensajeVacio, lista }: PropsSeccion) {
  const estaVacia = !lista.cargando && !lista.error && lista.actividades.length === 0;
  return (
    <section className="resultados mis-actividades__seccion" aria-labelledby={idTitulo} aria-busy={lista.cargando}>
      <h2 id={idTitulo}>{titulo}</h2>
      {estaVacia && (
        <div className="tarjeta mis-actividades__vacio">
          <p>{mensajeVacio}</p>
          <Link to="/" className="boton enlace-boton">
            Explorar actividades
          </Link>
        </div>
      )}
      {lista.actividades.length > 0 && (
        <ul className="resultados__lista">
          {lista.actividades.map((actividad) => (
            <TarjetaDeMiActividad key={actividad.id} actividad={actividad} />
          ))}
        </ul>
      )}
      {lista.cargando && <EsqueletoDeActividades />}
      {lista.error && (
        <div className="aviso-error mis-actividades__error" role="alert">
          <p>{lista.error}</p>
          <button type="button" className="boton-secundario" onClick={lista.reintentar}>
            Reintentar
          </button>
        </div>
      )}
      {lista.hayMas && !lista.cargando && !lista.error && (
        <button type="button" className="boton-secundario resultados__ver-mas" onClick={lista.verMas}>
          Ver más
        </button>
      )}
    </section>
  );
}

function TarjetaDeMiActividad({ actividad }: { actividad: ActividadPropia }) {
  const esIniciada = actividad.estado === 'iniciada';
  const rutaDetalle = `/actividades/${actividad.id}`;
  return (
    <li className="tarjeta tarjeta-actividad">
      {/* Glosario: solo una actividad Programada admite incorporaciones; ya iniciada no "falta" nadie */}
      <CabeceraDeTarjeta deporte={actividad.deporte} cuposLibres={esIniciada ? null : actividad.cuposLibres} />
      <h3 className="tarjeta-actividad__nombre">
        <Link to={rutaDetalle} className="tarjeta-actividad__enlace">
          {actividad.nombre}
        </Link>
      </h3>
      <FechaYLugar fechaHoraInicio={actividad.fechaHoraInicio} departamento={actividad.departamento} />
      <div className="tarjeta-actividad__etiquetas">
        {esIniciada ? (
          <span className="etiqueta etiqueta--iniciada">Iniciada</span>
        ) : (
          <span className="etiqueta etiqueta--programada">Programada</span>
        )}
        {esHoyEnUruguay(actividad.fechaHoraInicio) && <span className="etiqueta etiqueta--hoy">es hoy!</span>}
        {actividad.esOrganizador && <span className="etiqueta etiqueta--organizador">Organizada por vos</span>}
      </div>
      {actividad.fechaLimiteGastos && (
        <p className="tarjeta-actividad__limite">
          <span className="texto-suave">Fecha límite para gastos y pagos</span>
          <strong>{formatearFechaHoraCorta(actividad.fechaLimiteGastos)}</strong>
        </p>
      )}
      <LugaresDeActividad
        cupoMaximo={actividad.cupoMaximo}
        cuposOcupados={actividad.cuposOcupados}
        cuposLibres={actividad.cuposLibres}
      />
      <div className="tarjeta-actividad__pie">
        <Link
          to={rutaDetalle}
          className="boton-secundario enlace-boton tarjeta-actividad__detalle"
          aria-label={`Ver detalle de ${actividad.nombre}`}
        >
          Ver detalle
        </Link>
      </div>
    </li>
  );
}
