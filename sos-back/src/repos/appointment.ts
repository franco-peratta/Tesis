import { prisma } from "../config/db"

// Del médico, en un turno, solo hace falta el nombre: el resto de su perfil
// (teléfono, horarios) no tiene por qué llegarle al paciente.
const providerSummary = { select: { id: true, name: true } } as const

export const getAllAppointments = async () => {
	const data = await prisma.appointment.findMany({
		include: {
			provider: providerSummary,
			patient: { select: { id: true, name: true, dni: true, phoneNumber: true } }
		},
		orderBy: [{ date: "asc" }, { time: "asc" }]
	})
	return data
}

export const getById = async (id: string) => {
	const data = await prisma.appointment.findUnique({
		include: {
			patient: true,
			provider: providerSummary
		},
		where: {
			id
		}
	})
	return data
}

export const getByPatientId = async (id: number) => {
	const data = await prisma.appointment.findMany({
		where: {
			patientId: id
		},
		include: {
			provider: providerSummary,
			patient: { select: { id: true, name: true } }
		},
		orderBy: {
			date: "asc"
		}
	})
	return data
}

export const getByProviderIdAndStatus = async (
	id: number,
	status_list?: string[]
) => {
	const data = await prisma.appointment.findMany({
		where: {
			providerId: id,
			...(status_list ? { status: { in: status_list } } : {})
		},
		include: {
			provider: providerSummary,
			patient: true
		},
		orderBy: {
			date: "asc"
		}
	})
	return data
}
