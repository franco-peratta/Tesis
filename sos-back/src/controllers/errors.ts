import { Response } from "express"

/**
 * Responde un error sin exponer el objeto original. Antes los controladores
 * devolvían el error de Prisma tal cual, con detalles internos de la base
 * (nombres de tablas, consultas, rutas del servidor).
 */
export function sendError(res: Response, error: unknown, msg: string) {
	console.error(error)

	const code = (error as { code?: string })?.code

	if (code === "P2025") {
		return res.status(404).json({ msg: "No encontrado" })
	}
	if (code === "P2002") {
		return res.status(409).json({ msg: "El email ya está en uso" })
	}

	return res.status(500).json({ msg })
}
