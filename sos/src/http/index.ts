type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH"

const domain = process.env.REACT_APP_API_URL

interface HttpOptions {
  headers?: Record<string, string>
  params?: Record<string, any>
}

/** Error de la API con el código HTTP, para que cada pantalla elija el mensaje. */
export class HttpError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "HttpError"
    this.status = status
  }
}

export const NETWORK_ERROR_MESSAGE =
  "No se pudo conectar con el servidor. Si es la primera vez en un rato, puede tardar hasta un minuto en despertar: pruebe de nuevo."

function getTokenFromCookies(): string | undefined {
  const match = document.cookie.match(/(?:^|;\s*)token=([^;]*)/)
  return match?.[1]
}

/** Borra la sesión guardada (token y usuario). */
export function clearSessionCookies() {
  document.cookie = "token=; path=/; max-age=0"
  document.cookie = "user=; path=/; max-age=0"
}

export async function http<T>(
  method: HttpMethod,
  url: string,
  options?: HttpOptions
): Promise<Response<T>> {
  const token = getTokenFromCookies()

  const {
    headers = {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    params = {}
  } = options || {}

  const finalHeaders: Record<string, string> = {
    ...headers
  }

  if (token) {
    finalHeaders["Authorization"] = `Bearer ${token}`
  }

  const fetchOptions: RequestInit = {
    method,
    headers: finalHeaders
  }

  if (method === "GET" && Object.keys(params).length > 0) {
    const urlParams = new URLSearchParams(params)
    url += `?${urlParams.toString()}`
  }

  if (["POST", "PUT", "PATCH"].includes(method)) {
    fetchOptions.body = JSON.stringify(params)
  }

  let response: globalThis.Response
  try {
    response = await fetch(`${domain}${url}`, fetchOptions)
  } catch {
    throw new HttpError(NETWORK_ERROR_MESSAGE, 0)
  }

  if (!response.ok) {
    let errorBody
    try {
      errorBody = await response.json()
    } catch {
      errorBody = {}
    }

    // El backend responde { msg } en la mayoría de las rutas y { error } en
    // el login, el registro y los permisos.
    const errorMessage =
      errorBody?.msg ||
      errorBody?.error ||
      errorBody?.message ||
      "Ocurrió un error inesperado"

    // Sesión vencida o inválida (por ejemplo, tras cambiar el secreto del
    // servidor): se borra y se vuelve al login. Antes la cookie quedaba y la
    // app entraba en un bucle entre /login y /.
    if (response.status === 401 && !url.startsWith("/auth/")) {
      clearSessionCookies()
      window.location.assign("/login")
    }

    throw new HttpError(errorMessage, response.status)
  }

  const responseBody = (await response.json()) as Response<T>
  return responseBody
}

/** Mensaje para mostrar al usuario a partir de un error cualquiera. */
export function errorMessage(error: unknown, fallback = "Ocurrió un error inesperado") {
  return error instanceof Error && error.message ? error.message : fallback
}

interface Response<T> {
  data: T
  message?: string
}
