/**
 * Guarda la aplicación en el dispositivo para abrirla sin conexión y pide al navegador que no borre los
 * datos si le falta espacio. Solo se llama desde la gestión.
 */
export function instalar() {
  if (!import.meta.env.PROD) return;
  navigator.serviceWorker?.register('/sw.js', { scope: '/gestion' }).catch(() => {
    // Sin esto la aplicación sigue funcionando con conexión; no hay nada que pueda hacer quien la usa.
  });
  void navigator.storage?.persist?.();
}
