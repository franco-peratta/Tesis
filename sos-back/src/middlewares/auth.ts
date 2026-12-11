import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { User } from "@prisma/client"
import { getUserById } from "../repos/user"
import { getJwtSecret, JWT_ALGORITHM } from "../config/jwt"

export const ROLES = {
	patient: "patient",
	provider: "provider",
	admin: "admin"
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

type JWT = {
	id: number
	email: string
	role: Role
	iat: number
	nbf: number
	exp: number
	aud: string
	iss: string
	sub: string
}

export async function auth(
	req: Request & { user?: User },
	res: Response,
	next: NextFunction
) {
	const token = req.header("Authorization")?.replace("Bearer ", "")

	if (!token) {
		return res.status(401).send({ error: "Authentication failed" })
	}

	try {
		// El algoritmo se fija explícitamente: sin la lista, la librería acepta
		// el que diga el propio token.
		const decoded = jwt.verify(token, getJwtSecret(), {
			algorithms: [JWT_ALGORITHM],
			ignoreExpiration: false,
			ignoreNotBefore: true
		}) as JWT

		// El rol se toma de la base, no del token: así un cambio de rol (o una
		// baja) tiene efecto inmediato aunque el token siga vigente.
		const user = await getUserById(decoded.id)

		if (!user) {
			throw new Error("El usuario del token no existe")
		}

		req.user = user
		next()
	} catch (error) {
		// Un token vencido o inválido es esperable: alcanza con una línea.
		console.warn("Token rechazado:", (error as Error).message)
		res.status(401).send({ error: "Authentication failed" })
	}
}

export type AuthRequest = Request & { user?: User }

/** El usuario autenticado que dejó el middleware auth en la petición. */
export const currentUser = (req: Request) => (req as AuthRequest).user

export const isAdmin = (user?: User) => user?.role === ROLES.admin
export const isProvider = (user?: User) => user?.role === ROLES.provider
export const isPatient = (user?: User) => user?.role === ROLES.patient
/** Médico o administrador: quienes atienden y gestionan pacientes. */
export const isStaff = (user?: User) => isProvider(user) || isAdmin(user)

/** Restringe la ruta a los roles indicados. */
export function requireRole(...roles: Role[]) {
	return (
		req: Request & { user?: User },
		res: Response,
		next: NextFunction
	) => {
		if (!req.user || !roles.includes(req.user.role as Role)) {
			return res.status(403).send({ error: "No autorizado" })
		}
		next()
	}
}

/** Personal (médico o admin), o el propio usuario cuyo id viene en la URL. */
export function requireStaffOrSelf(
	req: Request & { user?: User },
	res: Response,
	next: NextFunction
) {
	const targetId = parseInt(req.params.id)

	if (isNaN(targetId)) {
		return res.status(400).send({ error: "Id inválido" })
	}

	if (isStaff(req.user) || req.user?.id === targetId) {
		return next()
	}

	return res.status(403).send({ error: "No autorizado" })
}

/** El administrador, o el propio usuario cuyo id viene en la URL. */
export function requireAdminOrSelf(
	req: Request & { user?: User },
	res: Response,
	next: NextFunction
) {
	const targetId = parseInt(req.params.id)

	if (isNaN(targetId)) {
		return res.status(400).send({ error: "Id inválido" })
	}

	if (isAdmin(req.user) || req.user?.id === targetId) {
		return next()
	}

	return res.status(403).send({ error: "No autorizado" })
}

/**
 * Restringe la ruta al propio usuario autenticado. Sin esta comprobación,
 * cualquier usuario logueado podía operar sobre cualquier otro con solo
 * cambiar el id de la URL.
 */
export function requireSelf(
	req: Request & { user?: User },
	res: Response,
	next: NextFunction
) {
	const targetId = parseInt(req.params.id)

	if (isNaN(targetId)) {
		return res.status(400).send({ error: "Id de usuario inválido" })
	}

	if (!req.user || req.user.id !== targetId) {
		return res.status(403).send({ error: "No autorizado" })
	}

	next()
}
