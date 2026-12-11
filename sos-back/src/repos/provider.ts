import { Provider, User } from "@prisma/client"
import bcrypt from "bcrypt"
import { prisma } from "../config/db"

// Lo que cualquier usuario autenticado puede ver de un médico: lo necesario
// para elegirlo y pedir un turno. Email y teléfono quedan para el propio
// médico y el administrador.
const publicFields = { id: true, name: true, shifts: true } as const

// Un médico nuevo arranca sin días de atención: los configura él mismo en su
// perfil. Con "{}" las apps fallaban al leer los días.
const day = { available: false, shifts: [] }
export const EMPTY_SHIFTS = JSON.stringify({
	monday: day,
	tuesday: day,
	wednesday: day,
	thursday: day,
	friday: day,
	saturday: day,
	sunday: day
})

export const getAll = async () => {
	return prisma.provider.findMany({
		select: publicFields,
		orderBy: { name: "asc" }
	})
}

export const getAllWithContact = async () => {
	const data = await prisma.provider.findMany({
		include: { user: { select: { email: true } } },
		orderBy: { name: "asc" }
	})
	return data.map(({ user, ...provider }) => ({ ...provider, email: user.email }))
}

export const getPublicProviderById = async (id: number) => {
	return prisma.provider.findUniqueOrThrow({
		where: { id },
		select: publicFields
	})
}

export const getProviderById = async (id: number) => {
	const data = await prisma.provider.findUniqueOrThrow({
		where: {
			id
		},
		include: {
			user: {
				select: {
					email: true
				}
			}
		}
	})
	return { ...data, email: data.user.email, user: null }
}

export const addProvider = async (provider: Omit<User & Provider, "id">) => {
	const data = await prisma.provider.create({
		data: {
			name: provider.name,
			phoneNumber: provider.phoneNumber,
			shifts: provider.shifts || EMPTY_SHIFTS,
			user: {
				create: {
					email: provider.email,
					password: await bcrypt.hash(provider.password, 10),
					role: "provider"
				}
			}
		}
	})
	return data
}

export const updateProvider = async (
	id: number,
	provider: Partial<Pick<Provider, "name" | "phoneNumber" | "shifts">>
) => {
	const data = await prisma.provider.update({
		where: {
			id
		},
		data: {
			name: provider.name,
			phoneNumber: provider.phoneNumber,
			// Si no vienen horarios se dejan los que había: antes se pisaban con "{}".
			...(provider.shifts ? { shifts: provider.shifts } : {})
		}
	})

	return data
}

/**
 * Da de baja al médico y a su usuario; sus turnos se borran en cascada.
 * Antes solo se borraba el perfil y el usuario quedaba huérfano.
 */
export const deleteProvider = async (id: number) => {
	await prisma.$transaction([
		prisma.provider.delete({ where: { id } }),
		prisma.user.delete({ where: { id } })
	])
}
