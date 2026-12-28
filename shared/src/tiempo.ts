/** Da el tiempo como `HH:MM:SS.d`, truncado a décimas igual que la aplicación original. */
export function formatearTiempo(ms: number): string {
  const total = Math.max(0, Math.floor(ms));
  const segundos = Math.floor(total / 1000);
  const dos = (n: number) => String(n).padStart(2, '0');
  const decima = Math.floor((total % 1000) / 100);
  return `${dos(Math.floor(segundos / 3600))}:${dos(Math.floor((segundos % 3600) / 60))}:${dos(segundos % 60)}.${decima}`;
}
