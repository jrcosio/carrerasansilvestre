export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export const cambios = (n: number) => plural(n, 'cambio', 'cambios');

export const horaLocal = (instante: string) =>
  new Date(instante).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Las fechas de las carreras no tienen hora: se muestran tal cual, sin pasar por la zona horaria. */
export const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
