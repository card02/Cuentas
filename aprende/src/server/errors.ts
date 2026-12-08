/** Error con código HTTP: los servicios lo lanzan y la API lo convierte en respuesta JSON. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message)
  }
}
