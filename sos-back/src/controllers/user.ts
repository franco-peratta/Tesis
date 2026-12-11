/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../config/db"
import { Request, Response } from "express"
import bcrypt from "bcrypt"
import { sendError } from "./errors"
import { MIN_PASSWORD_LENGTH } from "./auth"

// Campos que se pueden devolver al cliente. La contraseña nunca sale de la
// base: antes se serializaba el registro completo, hashes incluidos.
const publicUserFields = {
	id: true,
	email: true,
	role: true,
	created_at: true
}

export const getAll = async (_req: Request, res: Response) => {
	try {
		const data = await prisma.user.findMany({ select: publicUserFields })
		res.json({ data })
	} catch (error) {
		sendError(res, error, "Error, no se pudieron obtener los usuarios")
	}
}

export const getUserById = async (req: Request, res: Response) => {
	const userId = parseInt(req.params.id)
	try {
		const data = await prisma.user.findUniqueOrThrow({
			where: {
				id: userId
			},
			select: publicUserFields
		})

		res.json({ msg: "Usuario obtenido con éxito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener el usuario")
	}
}

export const updateUser = async (req: Request, res: Response) => {
	const userId = parseInt(req.params.id)
	const { email } = req.body
	try {
		const data = await prisma.user.update({
			where: {
				id: userId
			},
			data: {
				email
				// El rol no es editable por el propio usuario: permitirlo dejaba
				// que un paciente se convirtiera en médico.
				// La contraseña tampoco: se cambia con changePassword, que exige
				// la actual. Acá bastaba una sesión abierta para reemplazarla.
			},
			select: publicUserFields
		})
		res.json({ msg: "Usuario actualizado con éxito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo actualizar el usuario")
	}
}

/**
 * Cambio de contraseña del propio usuario. Pide la contraseña actual para que
 * una sesión olvidada abierta no alcance para quedarse con la cuenta.
 * Si la actual no coincide responde 400 y no 401: las apps tratan un 401
 * como sesión vencida y cierran la sesión.
 */
export const changePassword = async (req: Request, res: Response) => {
	const userId = parseInt(req.params.id)
	const { currentPassword, newPassword } = req.body ?? {}

	if (!currentPassword || !newPassword) {
		return res
			.status(400)
			.json({ msg: "Ingrese la contraseña actual y la nueva" })
	}
	if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
		return res.status(400).json({
			msg: `La contraseña nueva debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
		})
	}
	if (newPassword === currentPassword) {
		return res
			.status(400)
			.json({ msg: "La contraseña nueva debe ser distinta de la actual" })
	}

	try {
		const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
		const matches = await bcrypt.compare(currentPassword, user.password)
		if (!matches) {
			return res.status(400).json({ msg: "La contraseña actual es incorrecta" })
		}

		await prisma.user.update({
			where: { id: userId },
			data: { password: await bcrypt.hash(newPassword, 10) }
		})
		res.json({ msg: "Contraseña actualizada" })
	} catch (error) {
		sendError(res, error, "Error, no se pudo cambiar la contraseña")
	}
}

export const deleteUser = async (req: Request, res: Response) => {
	const userId = parseInt(req.params.id)

	try {
		const user = await prisma.user.findUniqueOrThrow({
			where: {
				id: userId
			},
			include: {
				patient: true,
				provider: true
			}
		})

		// El perfil (patient/provider) referencia al usuario, así que hay que
		// borrarlo primero — sus turnos se van en cascada. Al revés, la baja
		// fallaba con P2003 sin borrar nada.
		await prisma.$transaction(async (tx) => {
			if (user.patient) {
				await tx.patient.delete({ where: { id: user.patient.id } })
			}

			if (user.provider) {
				await tx.provider.delete({ where: { id: user.provider.id } })
			}

			await tx.user.delete({ where: { id: userId } })
		})

		res.status(204).end()
	} catch (error: any) {
		console.error(error)

		if (error.code === "P2025") {
			return res.status(404).json({ error: "Usuario no encontrado" })
		}

		res.status(500).json({ error: "Algo salio mal.." })
	}
}
