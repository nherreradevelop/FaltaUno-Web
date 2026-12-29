import type { ColorSemaforo, DatoDestacadoDelPronostico, HoraDeTendencia, TarjetaPronostico } from '../api/tipos';
import { IconoDelPronostico } from './IconoDelPronostico';

const LUCES_DEL_SEMAFORO: ColorSemaforo[] = ['rojo', 'amarillo', 'verde'];

interface PropsTarjetaDePronostico {
  tarjeta: TarjetaPronostico;
  /** Hora de inicio de la actividad ("20:30"): va en la cabecera y marca la columna de esa hora. */
  horaActividad: string;
  /** "Apto para nivel intermedio", o null si el informe no recomienda un nivel. */
  aptoPara: string | null;
}

/**
 * CU15: tarjeta del pronóstico dentro del detalle de la actividad (en mobile, resumida: el resto va en una hoja). Los datos ya vienen armados
 * por la API según el deporte; acá solo se dibujan. El semáforo siempre lleva su veredicto en texto (el color no es
 * la única señal). Con IA suma titular, interpretación, mejor horario y consejo; sin IA muestra solo datos y avisos.
 */
export function TarjetaDePronostico({ tarjeta, horaActividad, aptoPara }: PropsTarjetaDePronostico) {
  return (
    <>
      <div className="pronostico__cabecera">
        <h2 id="titulo-pronostico">Pronóstico</h2>
        <span className="pronostico__hora-actividad">a las {horaActividad}</span>
      </div>
      <Semaforo tarjeta={tarjeta} />
      <Datos datos={tarjeta.datos} />
      <HoraPorHora tarjeta={tarjeta} horaActividad={horaActividad} />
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
        <p>
          <strong>Consejo:</strong> {tarjeta.consejo}
        </p>
      )}
    </>
  );
}

/** Todos los datos pesan lo mismo, en una fila; en angosto, cuatro van de a dos. */
function Datos({ datos }: { datos: DatoDestacadoDelPronostico[] }) {
  if (datos.length === 0) return null;
  return (
    <ul className="pronostico__datos" aria-label="Datos del pronóstico">
      {datos.map((dato) => (
        <li key={dato.etiqueta} className="pronostico__dato">
          <span className="pronostico__dato-valor">
            <IconoDelPronostico emoji={dato.icono} />
            {dato.unidad ? `${dato.valor}\u00a0${dato.unidad}` : dato.valor}
          </span>
          <span className="pronostico__dato-etiqueta">{dato.etiqueta}</span>
        </li>
      ))}
    </ul>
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

/** Las horas del pronóstico; una API anterior solo las mandaba junto con el horario sugerido. */
function horasDe(tarjeta: TarjetaPronostico): HoraDeTendencia[] {
  return tarjeta.horas ?? tarjeta.mejorHorario?.horas ?? [];
}

/** Las horas van siempre; arriba, el horario sugerido si la IA encontró uno mejor. */
function HoraPorHora({ tarjeta, horaActividad }: { tarjeta: TarjetaPronostico; horaActividad: string }) {
  const horas = horasDe(tarjeta);
  if (horas.length === 0 && tarjeta.mejorHorario === null) return null;
  const estaLaDeLaActividad = horas.some(({ hora }) => esLaMismaHora(hora, horaActividad));
  return (
    <div className="pronostico__tendencia">
      <p className="pronostico__tendencia-texto">{tarjeta.mejorHorario?.texto ?? 'Hora por hora'}</p>
      {horas.length > 0 && (
        <>
          <ul className="pronostico__horas" aria-label="Próximas horas">
            {horas.map((hora) => (
              <ColumnaDeHora key={hora.hora} hora={hora} esLaDeLaActividad={esLaMismaHora(hora.hora, horaActividad)} />
            ))}
          </ul>
          <p className="pronostico__nota">
            Viento y probabilidad de lluvia.{estaLaDeLaActividad && ' La hora marcada es la de la actividad.'}
          </p>
        </>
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
      <span>{hora.probabilidadLluvia} %</span>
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
