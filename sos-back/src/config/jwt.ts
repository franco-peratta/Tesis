// El secreto que firma los JWT. Sin valor por defecto: con un default escrito
// en el código (que es público), cualquiera podía fabricar un token válido y
// entrar como cualquier usuario.
const MIN_SECRET_LENGTH = 32

export const JWT_ALGORITHM = "HS512" as const

export function getJwtSecret(): string {
	const secret = process.env.JWT_SECRET

	if (!secret || secret.length < MIN_SECRET_LENGTH) {
		throw new Error(
			`JWT_SECRET no está definido o tiene menos de ${MIN_SECRET_LENGTH} caracteres`
		)
	}

	return secret
}

export function getJwtExpiration(): string {
	return process.env.JWT_EXPIRATION || "3h"
}
