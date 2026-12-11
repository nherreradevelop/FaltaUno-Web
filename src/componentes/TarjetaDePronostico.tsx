import type { TarjetaPronostico } from '../api/tipos';

type MejorHorario = NonNullable<TarjetaPronostico['mejorHorario']>;

/**
 * CU15: tarjeta del pronóstico dentro del detalle de la actividad. Los datos ya vienen armados por la API según el
 * deporte; acá solo se dibujan. El semáforo siempre lleva su veredicto en texto (el color no es la única señal).
 * Con IA suma titular, interpretación, mejor horario y consejo; sin IA muestra solo datos y avisos objetivos.
 */
export function TarjetaDePronostico({ tarjeta }: { tarjeta: TarjetaPronostico }) {
  return (
    <>
      <div className="pronostico__cabecera">
        <h2 id="titulo-pronostico">Pronóstico para la actividad</h2>
        <span className={`pronostico__semaforo pronostico__semaforo--${tarjeta.semaforo}`}>{tarjeta.veredicto}</span>
      </div>
      {tarjeta.titular && <p className="pronostico__titular">{tarjeta.titular}</p>}
      {tarjeta.datos.length > 0 && (
        <ul className="pronostico__datos" aria-label="Datos del pronóstico">
          {tarjeta.datos.map((dato) => (
            <li key={dato.etiqueta} className="pronostico__dato">
              <span className="pronostico__valor">
                <span aria-hidden="true">{dato.icono}</span>
                {dato.valor}
                {dato.unidad && <span className="pronostico__unidad">{dato.unidad}</span>}
              </span>
              <span className="pronostico__etiqueta">{dato.etiqueta}</span>
            </li>
          ))}
        </ul>
      )}
      {tarjeta.avisos.length > 0 && (
        <ul className="pronostico__avisos" aria-label="Avisos">
          {tarjeta.avisos.map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      )}
      {tarjeta.interpretacion && <p>{tarjeta.interpretacion}</p>}
      {tarjeta.mejorHorario && <MejorHorarioSugerido mejorHorario={tarjeta.mejorHorario} />}
      {tarjeta.consejo && (
        <p className="pronostico__consejo">
          <strong>Consejo:</strong> {tarjeta.consejo}
        </p>
      )}
    </>
  );
}

function MejorHorarioSugerido({ mejorHorario }: { mejorHorario: MejorHorario }) {
  return (
    <div className="pronostico__tendencia">
      <p className="pronostico__tendencia-texto">{mejorHorario.texto}</p>
      {mejorHorario.horas.length > 0 && (
        <ul className="pronostico__horas" aria-label="Próximas horas">
          {mejorHorario.horas.map((hora) => (
            <li key={hora.hora}>
              <b>{hora.hora}</b>
              <span className="pronostico__barra" aria-hidden="true">
                <span style={{ height: `${Math.max(6, hora.probabilidadLluvia)}%` }} />
              </span>
              {hora.probabilidadLluvia} % lluvia
              <br />
              {hora.viento} {hora.unidadViento}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
