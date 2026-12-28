import { Vacio } from '../diseno/componentes.tsx';

export function SinDatos({ anio }: { anio?: string }) {
  if (anio === undefined) {
    return (
      <Vacio titulo="Todavía no hay ninguna carrera">
        Aquí saldrán los tiempos de la próxima San Silvestre Purriega.
      </Vacio>
    );
  }
  return <Vacio titulo={`No hay datos de ${anio}`}>Elige uno de los años de arriba.</Vacio>;
}
