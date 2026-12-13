import { Request, Response, NextFunction } from "express"

/**
 * Límite simple de intentos fallidos de login por IP, en memoria. Alcanza para
 * una sola instancia (como en Render); sin esto se podía probar contraseñas
 * sin freno. Solo cuentan los intentos fallidos: un login correcto no consume
 * cupo y además reinicia el contador.
 */
export function loginRateLimit({
	maxAttempts = 10,
	windowMs = 15 * 60 * 1000
} = {}) {
	const attempts = new Map<string, { count: number; resetAt: number }>()

	return (req: Request, res: Response, next: NextFunction) => {
		const key = req.ip || "unknown"
		const now = Date.now()
		const entry = attempts.get(key)

		if (entry && entry.resetAt <= now) {
			attempts.delete(key)
		} else if (entry && entry.count >= maxAttempts) {
			res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000))
			return res
				.status(429)
				.send({ error: "Demasiados intentos. Probá de nuevo en unos minutos." })
		}

		res.on("finish", () => {
			if (res.statusCode === 401) {
				const current = attempts.get(key)
				if (current && current.resetAt > Date.now()) {
					current.count++
				} else {
					attempts.set(key, { count: 1, resetAt: Date.now() + windowMs })
				}
			} else if (res.statusCode < 400) {
				attempts.delete(key)
			}
		})

		next()
	}
}

/**
 * Límite de pedidos por IP, cuente o no como fallido. Para rutas que mandan
 * mails o prueban enlaces (recuperar la contraseña): sin esto alguien podía
 * llenar de mails la casilla de otra persona o probar enlaces sin freno.
 */
export function requestRateLimit({
	maxRequests = 5,
	windowMs = 15 * 60 * 1000
} = {}) {
	const requests = new Map<string, { count: number; resetAt: number }>()

	return (req: Request, res: Response, next: NextFunction) => {
		const key = req.ip || "unknown"
		const now = Date.now()
		let entry = requests.get(key)

		if (!entry || entry.resetAt <= now) {
			entry = { count: 0, resetAt: now + windowMs }
			requests.set(key, entry)
		}
		if (entry.count >= maxRequests) {
			res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000))
			return res
				.status(429)
				.send({ error: "Demasiados intentos. Probá de nuevo en unos minutos." })
		}
		entry.count++
		next()
	}
}
