/** Error con un mensaje en español listo para mostrar a quien usa la aplicación. */
export class ErrorApp extends Error {
  readonly http: number;
  readonly codigo: string;
  readonly campo: string | undefined;
  readonly cabeceras: Record<string, string>;

  constructor(
    http: number,
    codigo: string,
    mensaje: string,
    { campo, cabeceras = {} }: { campo?: string; cabeceras?: Record<string, string> } = {},
  ) {
    super(mensaje);
    this.http = http;
    this.codigo = codigo;
    this.campo = campo;
    this.cabeceras = cabeceras;
  }

  cuerpo() {
    return {
      error: { codigo: this.codigo, mensaje: this.message, ...(this.campo ? { campo: this.campo } : {}) },
    };
  }
}

export const noEncontrado = (mensaje = 'No se ha encontrado') => new ErrorApp(404, 'no_encontrado', mensaje);
