/*
 * Crea (o actualiza) el usuario médico genérico que se comparte con los
 * médicos que participan de las pruebas de usabilidad y la encuesta.
 *
 * A diferencia de seed.mjs, NO borra la base: solo agrega este usuario.
 *
 * La contraseña no se escribe acá porque el repo es público: se toma de la
 * variable PRUEBA_MEDICO_PASSWORD (definida en el .env local, que no se sube).
 *
 * Uso: node prisma/seed-prueba.mjs
 */

import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcrypt"

const EMAIL = "medico.prueba@mail.com"
const NAME = "Médico de Prueba"

const weekday = {
	available: true,
	shifts: [
		{ from: 9, to: 13 },
		{ from: 14, to: 18 }
	]
}
const dayOff = { available: false, shifts: [] }

const shifts = JSON.stringify({
	monday: weekday,
	tuesday: weekday,
	wednesday: weekday,
	thursday: weekday,
	friday: weekday,
	saturday: dayOff,
	sunday: dayOff
})

const password = process.env.PRUEBA_MEDICO_PASSWORD
if (!password) {
	console.error("Falta definir PRUEBA_MEDICO_PASSWORD en el .env")
	process.exit(1)
}

const prisma = new PrismaClient()

async function main() {
	const hash = await bcrypt.hash(password, 10)

	const existing = await prisma.user.findUnique({ where: { email: EMAIL } })
	if (existing) {
		await prisma.user.update({
			where: { email: EMAIL },
			data: { password: hash }
		})
		console.log(`Usuario ${EMAIL} ya existía: se actualizó la contraseña.`)
		return
	}

	await prisma.user.create({
		data: {
			email: EMAIL,
			password: hash,
			role: "provider",
			provider: { create: { name: NAME, shifts } }
		}
	})
	console.log(`Usuario ${EMAIL} creado.`)
}

main()
	.catch((e) => {
		console.error(e)
		process.exit(1)
	})
	.finally(() => prisma.$disconnect())
