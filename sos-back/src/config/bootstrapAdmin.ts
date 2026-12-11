import bcrypt from "bcrypt"
import { prisma } from "./db"

const MIN_ADMIN_PASSWORD_LENGTH = 12

/**
 * Crea el usuario administrador a partir de ADMIN_EMAIL y ADMIN_PASSWORD si
 * todavía no existe. Se hace al arrancar porque en Render la base se restaura
 * desde el repositorio en cada despliegue, y la contraseña no puede estar en
 * el código ni en la base pública: vive solo en las variables de entorno.
 *
 * Si ya existe un usuario con ese email, no se lo modifica.
 */
export async function bootstrapAdmin() {
	const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
	const password = process.env.ADMIN_PASSWORD

	if (!email || !password) {
		return
	}

	if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
		console.error(
			`ADMIN_PASSWORD debe tener al menos ${MIN_ADMIN_PASSWORD_LENGTH} caracteres; no se creó el administrador`
		)
		return
	}

	const existing = await prisma.user.findUnique({ where: { email } })

	if (existing) {
		if (existing.role !== "admin") {
			console.error(
				`ADMIN_EMAIL (${email}) ya pertenece a un usuario con rol ${existing.role}; no se lo convierte en administrador`
			)
		}
		return
	}

	await prisma.user.create({
		data: {
			email,
			password: await bcrypt.hash(password, 10),
			role: "admin"
		}
	})
	console.log(`Administrador creado: ${email}`)
}
