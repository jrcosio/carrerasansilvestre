export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border-l-4 border-rojo bg-rojo/8 px-4 py-3 font-semibold text-rojo-vivo"
    >
      {texto}
    </p>
  );
}
