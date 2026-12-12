import type { ColorSemaforo, DatoDestacadoDelPronostico, HoraDeTendencia, TarjetaPronostico } from '../api/tipos';

const LUCES_DEL_SEMAFORO: ColorSemaforo[] = ['rojo', 'amarillo', 'verde'];

interface PropsTarjetaDePronostico {
  tarjeta: TarjetaPronostico;
  /** Hora de inicio de la actividad ("20:30"): va en la cabecera y marca la columna de esa hora. */
  horaActividad: string;
  /** "Apto para nivel intermedio", o null si el informe no recomienda un nivel. */
  aptoPara: string | null;
}

/**
 * CU15: tarjeta del pronóstico dentro del detalle de la actividad (igual que en mobile). Los datos ya vienen armados
 * por la API según el deporte; acá solo se dibujan. El semáforo siempre lleva su veredicto en texto (el color no es
 * la única señal). Con IA suma titular, interpretación, mejor horario y consejo; sin IA muestra solo datos y avisos.
 */
export function TarjetaDePronostico({ tarjeta, horaActividad, aptoPara }: PropsTarjetaDePronostico) {
  const [datoPrincipal, ...otrosDatos] = tarjeta.datos;
  return (
    <>
      <div className="pronostico__cabecera">
        <h2 id="titulo-pronostico">Pronóstico para la actividad</h2>
        <span className="pronostico__hora-actividad">a las {horaActividad}</span>
      </div>
      {datoPrincipal && <DatoPrincipal dato={datoPrincipal} otrosDatos={otrosDatos} />}
      <Semaforo tarjeta={tarjeta} />
      {tarjeta.mejorHorario && <MejorHorarioSugerido mejorHorario={tarjeta.mejorHorario} horaActividad={horaActividad} />}
      {aptoPara && <p className="pronostico__apto">{aptoPara}</p>}
      {tarjeta.avisos.length > 0 && (
        <ul className="pronostico__avisos" aria-label="Avisos">
          {tarjeta.avisos.map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      )}
      {tarjeta.interpretacion && <p>{tarjeta.interpretacion}</p>}
      {tarjeta.consejo && (
        <p className="pronostico__consejo">
          <strong>Consejo:</strong> {tarjeta.consejo}
        </p>
      )}
    </>
  );
}

/** El primer dato que manda la API va grande, como titular; los demás, cada uno en su recuadro. */
function DatoPrincipal({ dato, otrosDatos }: { dato: DatoDestacadoDelPronostico; otrosDatos: DatoDestacadoDelPronostico[] }) {
  return (
    <>
      <div className="pronostico__principal">
        <span className="pronostico__icono" aria-hidden="true">
          {dato.icono}
        </span>
        <div>
          <p className="pronostico__valor">
            {dato.valor}
            {dato.unidad && <span className="pronostico__unidad">{dato.unidad}</span>}
          </p>
          <p className="pronostico__descripcion">{dato.etiqueta}</p>
        </div>
      </div>
      {otrosDatos.length > 0 && (
        <ul className="pronostico__datos" aria-label="Datos del pronóstico">
          {otrosDatos.map((otro) => (
            <li key={otro.etiqueta} className="pronostico__dato">
              <span className="pronostico__dato-valor">
                <span aria-hidden="true">{otro.icono}</span>
                {otro.valor}
                {otro.unidad && <span className="pronostico__dato-unidad">{otro.unidad}</span>}
              </span>
              <span className="pronostico__dato-etiqueta">{otro.etiqueta}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Las tres luces son decorativas: el veredicto en texto es lo que se lee (y lo que anuncia el lector de pantalla). */
function Semaforo({ tarjeta }: { tarjeta: TarjetaPronostico }) {
  return (
    <div className="pronostico__semaforo">
      <span className="pronostico__luces" aria-hidden="true">
        {LUCES_DEL_SEMAFORO.map((color) => (
          <span
            key={color}
            className={`pronostico__luz pronostico__luz--${color}${color === tarjeta.semaforo ? ' pronostico__luz--encendida' : ''}`}
          />
        ))}
      </span>
      <div>
        <p className="pronostico__veredicto">{tarjeta.veredicto}</p>
        {tarjeta.titular && <p className="pronostico__titular">{tarjeta.titular}</p>}
      </div>
    </div>
  );
}

function MejorHorarioSugerido({
  mejorHorario,
  horaActividad,
}: {
  mejorHorario: NonNullable<TarjetaPronostico['mejorHorario']>;
  horaActividad: string;
}) {
  return (
    <div className="pronostico__tendencia">
      <p className="pronostico__tendencia-texto">{mejorHorario.texto}</p>
      {mejorHorario.horas.length > 0 && (
        <ul className="pronostico__horas" aria-label="Próximas horas">
          {mejorHorario.horas.map((hora) => (
            <ColumnaDeHora key={hora.hora} hora={hora} esLaDeLaActividad={esLaMismaHora(hora.hora, horaActividad)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ColumnaDeHora({ hora, esLaDeLaActividad }: { hora: HoraDeTendencia; esLaDeLaActividad: boolean }) {
  const clase = esLaDeLaActividad ? 'pronostico__hora pronostico__hora--actividad' : 'pronostico__hora';
  return (
    <li className={clase} aria-current={esLaDeLaActividad ? 'time' : undefined}>
      <span>{soloLaHora(hora.hora)}</span>
      <b>
        {hora.viento} {hora.unidadViento}
      </b>
      <span className="pronostico__barra" aria-hidden="true">
        <span style={{ height: `${Math.max(6, hora.probabilidadLluvia)}%` }} />
      </span>
      <span>{hora.probabilidadLluvia} % lluvia</span>
    </li>
  );
}

/** "20:00" → "20 h". */
function soloLaHora(hora: string): string {
  return `${hora.slice(0, 2)} h`;
}

/** La columna de la tendencia ("20:00") que corresponde a la hora de inicio de la actividad ("20:30"). */
function esLaMismaHora(horaDeTendencia: string, horaActividad: string): boolean {
  return horaDeTendencia.slice(0, 2) === horaActividad.slice(0, 2);
}
