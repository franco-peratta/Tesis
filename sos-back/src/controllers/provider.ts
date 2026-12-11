import { Request, Response } from "express"
import * as repo from "../repos/provider"
import { isAdmin, currentUser } from "../middlewares/auth"
import { MIN_PASSWORD_LENGTH } from "./auth"
import { sendError } from "./errors"

export const getAll = async (req: Request, res: Response) => {
	try {
		const data = isAdmin(currentUser(req))
			? await repo.getAllWithContact()
			: await repo.getAll()
		res.json({ data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener los provedores")
	}
}

export const getProviderById = async (req: Request, res: Response) => {
	const providerId = parseInt(req.params.id)

	if (isNaN(providerId)) {
		return res.status(400).json({ msg: "Id inválido" })
	}

	try {
		const canSeeContact = isAdmin(currentUser(req)) || currentUser(req)?.id === providerId
		const data = canSeeContact
			? await repo.getProviderById(providerId)
			: await repo.getPublicProviderById(providerId)

		res.json({ msg: "provider obetenido exitosamente", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener el provedor")
	}
}

export const addProvider = async (req: Request, res: Response) => {
	const { email, password, name, phoneNumber, shifts } = req.body

	if (!email || !name) {
		return res.status(400).json({ msg: "Faltan datos obligatorios" })
	}
	if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
		return res.status(400).json({
			msg: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
		})
	}

	try {
		const data = await repo.addProvider({
			email,
			password,
			role: "provider",
			name,
			phoneNumber,
			shifts,
			created_at: new Date()
		})
		res.json({ msg: "Provedor agregado exitosamente!", data: data.id })
	} catch (error) {
		sendError(res, error, "Error inesperado al agregar el provedor")
	}
}

export const updateProvider = async (req: Request, res: Response) => {
	const providerId = parseInt(req.params.id)
	const { name, phoneNumber, shifts } = req.body
	try {
		const data = await repo.updateProvider(providerId, {
			name,
			phoneNumber,
			shifts
		})
		res.json({ msg: "provedor actualizado exitosamente", data })
	} catch (error) {
		sendError(res, error, "Error inesperado al actualizar el proveedor")
	}
}

export const deleteProvider = async (req: Request, res: Response) => {
	const providerId = parseInt(req.params.id)
	try {
		await repo.deleteProvider(providerId)
		res.json({ msg: "provedor eliminado con exito", data: providerId })
	} catch (error) {
		sendError(res, error, "Error, no se pudo eliminar el provedor")
	}
}
