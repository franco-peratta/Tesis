import bcrypt from "bcrypt"
import { prisma } from "../config/db"

/** Guarda un enlace nuevo y borra los anteriores del mismo usuario. */
export const createResetToken = async (userId: number, tokenHash: string, expiresAt: Date) => {
	await prisma.$transaction([
		prisma.passwordResetToken.deleteMany({ where: { userId } }),
		prisma.passwordResetToken.create({ data: { userId, tokenHash, expiresAt } })
	])
}

export const getResetToken = (tokenHash: string) =>
	prisma.passwordResetToken.findUnique({ where: { tokenHash } })

/** Cambia la contraseña y borra todos los enlaces del usuario: cada uno sirve una vez. */
export const resetPasswordWithToken = async (userId: number, newPassword: string) => {
	const password = await bcrypt.hash(newPassword, 10)
	await prisma.$transaction([
		prisma.user.update({ where: { id: userId }, data: { password } }),
		prisma.passwordResetToken.deleteMany({ where: { userId } })
	])
}
