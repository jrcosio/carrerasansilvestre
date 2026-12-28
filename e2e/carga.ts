/**
 * Simula a muchas personas siguiendo la clasificación a la vez: cada una abre la página y después consulta
 * cada 5 segundos, igual que la web. Dura unos 40 segundos.
 * Uso: npm run carga -- [dirección] [visitantes]
 */
const base = process.argv[2] ?? 'http://localhost:3000';
const visitantes = Number(process.argv[3] ?? 500);

const ENTRADA_MS = 10_000;
const DURACION_MS = 40_000;
const CONSULTA_MS = 5000;
const LIMITE_PAGINA_MS = 2000;

const pagina: number[] = [];
const consulta: number[] = [];
const fallos = new Map<string, number>();
const espera = (ms: number) => new Promise((seguir) => setTimeout(seguir, ms));

async function pedir(ruta: string, etiqueta?: string) {
  const r = await fetch(new URL(ruta, base), etiqueta ? { headers: { 'if-none-match': etiqueta } } : {});
  const texto = await r.text();
  if (!r.ok && r.status !== 304) throw new Error(`${r.status} en ${ruta}`);
  return { texto, etiqueta: r.headers.get('etag') ?? undefined };
}

async function medir<T>(donde: number[], tarea: () => Promise<T>): Promise<T | undefined> {
  const inicio = performance.now();
  try {
    const resultado = await tarea();
    donde.push(performance.now() - inicio);
    return resultado;
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    fallos.set(motivo, (fallos.get(motivo) ?? 0) + 1);
    return undefined;
  }
}

async function clasificacion(etiqueta?: string) {
  const { texto } = await pedir('/api/publico/ediciones');
  const [ultima] = JSON.parse(texto) as { anio: number }[];
  if (!ultima) return undefined;
  return (await pedir(`/api/publico/ediciones/${ultima.anio}/clasificacion`, etiqueta)).etiqueta;
}

async function visitar(fin: number) {
  await espera(Math.random() * ENTRADA_MS);
  let etiqueta = await medir(pagina, async () => {
    const { texto } = await pedir('/');
    const recursos = [...texto.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1] as string);
    if (recursos.length === 0) throw new Error('La página no carga ningún recurso');
    const [vigente] = await Promise.all([clasificacion(), ...recursos.map((r) => pedir(r))]);
    return vigente;
  });
  while (performance.now() + CONSULTA_MS < fin) {
    await espera(CONSULTA_MS);
    etiqueta = (await medir(consulta, () => clasificacion(etiqueta))) ?? etiqueta;
  }
}

const percentil = (datos: number[], p: number) =>
  Math.round(datos.toSorted((a, b) => a - b)[Math.floor((datos.length - 1) * p)] ?? Number.NaN);
const resumen = (datos: number[]) =>
  `${datos.length} veces, mitad por debajo de ${percentil(datos, 0.5)} ms, 95 % por debajo de ${percentil(datos, 0.95)} ms, máximo ${percentil(datos, 1)} ms`;

const fin = performance.now() + DURACION_MS;
await Promise.all(Array.from({ length: visitantes }, () => visitar(fin)));

console.log(`${visitantes} visitantes en ${base}`);
console.log(`Abrir la página: ${resumen(pagina)}`);
console.log(`Actualizarla:    ${resumen(consulta)}`);
for (const [motivo, veces] of fallos) console.log(`Fallo: ${motivo} (${veces})`);
if (fallos.size > 0 || !(percentil(pagina, 0.95) < LIMITE_PAGINA_MS)) {
  console.log('NO cumple');
  process.exitCode = 1;
} else console.log('Cumple');

export {};
