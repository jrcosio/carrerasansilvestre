import mascota from './imagenes/mascota.webp';

/** La del cartel oficial: un muñeco de nieve que corre en albarcas. */
export function Mascota({ className = '' }: { className?: string }) {
  return (
    <img
      src={mascota}
      alt="Mascota de la San Silvestre Purriega"
      width={409}
      height={691}
      className={`h-auto ${className}`}
    />
  );
}
