import { prisma } from "../config/db"
import { Request, Response } from "express"
import {
	getAllAppointments,
	getById,
	getByPatientId,
	getByProviderIdAndStatus
} from "../repos/appointment"
import { Appointment, Provider, User } from "@prisma/client"
import { sendEmail } from "../email"
import { isAdmin, isPatient, isProvider, isStaff, currentUser } from "../middlewares/auth"
import { sendError } from "./errors"

export const STATUSES = ["espera", "en_progreso", "terminado", "cancelado"]

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const TIME_REGEX = /^\d{1,2}:\d{2}$/

/** El médico o el paciente del turno. */
const isParticipant = (
	user: User | undefined,
	appointment: Pick<Appointment, "patientId" | "providerId">
) =>
	!!user &&
	(user.id === appointment.patientId || user.id === appointment.providerId)

/** Busca el turno y comprueba que quien opera sea parte de él o admin. */
const findOwnAppointment = async (req: Request, res: Response) => {
	const appointment = await prisma.appointment.findUnique({
		where: { id: req.params.id }
	})

	if (!appointment) {
		res.status(404).json({ msg: "Turno no encontrado" })
		return null
	}
	if (!isAdmin(currentUser(req)) && !isParticipant(currentUser(req), appointment)) {
		res.status(403).json({ msg: "No autorizado" })
		return null
	}
	return appointment
}

const toMinutes = (time: string) => {
	const [hours, minutes] = time.split(":").map(Number)
	return hours * 60 + minutes
}

/**
 * Un horario está ocupado si se superpone con otro turno activo del médico
 * ese día. La app ya ocultaba esos horarios, pero el backend no lo validaba:
 * con una llamada directa se podían duplicar turnos.
 */
const isSlotTaken = async (
	providerId: number,
	date: string,
	time: string,
	excludeId?: string,
	duration = 30
) => {
	const sameDay = await prisma.appointment.findMany({
		where: {
			providerId,
			date,
			status: { not: "cancelado" },
			...(excludeId ? { id: { not: excludeId } } : {})
		}
	})
	const start = toMinutes(time)
	const end = start + duration
	return sameDay.some((other) => {
		const otherStart = toMinutes(other.time)
		const otherEnd = otherStart + (other.duration || 30)
		return start < otherEnd && otherStart < end
	})
}

export const getAll = async (_req: Request, res: Response) => {
	try {
		const data = await getAllAppointments()
		res.json({ data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener los turnos")
	}
}

export const getAppointmentById = async (req: Request, res: Response) => {
	try {
		const data = await getById(req.params.id)

		if (!data) {
			return res.status(404).json({ msg: "Turno no encontrado" })
		}
		if (!isAdmin(currentUser(req)) && !isParticipant(currentUser(req), data)) {
			return res.status(403).json({ msg: "No autorizado" })
		}

		res.json({ msg: "Turno obtenido con exito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener el turno")
	}
}

export const getAppointmentsByPatientId = async (
	req: Request,
	res: Response
) => {
	const patientId = parseInt(req.params.id)
	try {
		const data = await getByPatientId(patientId)
		res.json({ msg: "Turno obtenido con exito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener el turno")
	}
}

export const getAppointmentsByProviderId = async (
	req: Request,
	res: Response
) => {
	const providerId = parseInt(req.params.id)
	// Sin el parámetro status la ruta tiraba una excepción fuera del try y la
	// petición quedaba colgada.
	const status = req.query?.status
	const statusList =
		typeof status === "string" && status.length > 0
			? status.split(",")
			: undefined
	try {
		const data = await getByProviderIdAndStatus(providerId, statusList)
		res.json({ msg: "Turno obtenido con exito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo obtener el turno")
	}
}

export const addAppointment = async (req: Request, res: Response) => {
	const user = currentUser(req)!
	const { date, time } = req.body
	let patientId = parseInt(req.body.patientId)
	let providerId = parseInt(req.body.providerId)

	// Cada rol solo puede crear turnos propios: el paciente para sí mismo y el
	// médico en su propia agenda. El administrador, para cualquiera.
	if (isPatient(user)) {
		patientId = user.id
	} else if (isProvider(user)) {
		providerId = user.id
	}

	if (isNaN(patientId) || isNaN(providerId)) {
		return res.status(400).json({ msg: "Faltan el paciente o el médico" })
	}
	if (!DATE_REGEX.test(date) || !TIME_REGEX.test(time)) {
		return res.status(400).json({ msg: "Fecha u hora inválidas" })
	}

	try {
		if (await isSlotTaken(providerId, date, time)) {
			return res.status(409).json({ msg: "Ese horario ya está ocupado" })
		}

		const new_appointment = await prisma.appointment.create({
			data: {
				date,
				time,
				// Todo turno nace en espera; el estado se cambia después.
				status: "espera",
				patient: { connect: { id: patientId } },
				provider: { connect: { id: providerId } }
			}
		})

		sendAppointmentCreationEmail(new_appointment).catch(console.error)

		res.json({ msg: "Turno agregado con éxito", new_appointment })
	} catch (error) {
		sendError(res, error, "Error, no se pudo agregar el turno")
	}
}

/** Reasignar un turno (paciente, médico, fecha u hora). Solo administrador. */
export const updateAppointment = async (req: Request, res: Response) => {
	const appointmentId = req.params.id
	const { patientId, providerId, date, time, status } = req.body

	if (date !== undefined && !DATE_REGEX.test(date)) {
		return res.status(400).json({ msg: "Fecha inválida" })
	}
	if (time !== undefined && !TIME_REGEX.test(time)) {
		return res.status(400).json({ msg: "Hora inválida" })
	}
	if (status !== undefined && !STATUSES.includes(status)) {
		return res.status(400).json({ msg: "Estado inválido" })
	}

	try {
		const current = await prisma.appointment.findUnique({
			where: { id: appointmentId }
		})
		if (!current) {
			return res.status(404).json({ msg: "Turno no encontrado" })
		}

		const next = {
			patientId:
				patientId !== undefined ? parseInt(patientId) : current.patientId,
			providerId:
				providerId !== undefined ? parseInt(providerId) : current.providerId,
			date: date ?? current.date,
			time: time ?? current.time,
			status: status ?? current.status
		}

		if (
			next.status !== "cancelado" &&
			(await isSlotTaken(next.providerId, next.date, next.time, appointmentId))
		) {
			return res.status(409).json({ msg: "Ese horario ya está ocupado" })
		}

		// Antes este update leía campos con errores de tipeo (patienId, data)
		// y nunca cambiaba ni el paciente ni la fecha.
		const data = await prisma.appointment.update({
			where: { id: appointmentId },
			data: next
		})
		res.json({ msg: "Turno actualizado con éxito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo actualizar el turno")
	}
}

export const updateAppointmentStatus = async (req: Request, res: Response) => {
	const { status } = req.body

	if (!STATUSES.includes(status)) {
		return res.status(400).json({ msg: "Estado inválido" })
	}

	try {
		const appointment = await findOwnAppointment(req, res)
		if (!appointment) return

		// El paciente puede cancelar su turno o marcarlo en progreso al unirse
		// a la llamada, y solo mientras siga activo. Terminarlo, o reabrir uno
		// cancelado o terminado, queda para el médico.
		if (!isStaff(currentUser(req))) {
			const isActive = ["espera", "en_progreso"].includes(appointment.status)
			if (!isActive) {
				return res
					.status(409)
					.json({ msg: `El turno ya está ${appointment.status === "cancelado" ? "cancelado" : "terminado"}` })
			}
			if (!["cancelado", "en_progreso"].includes(status)) {
				return res.status(403).json({ msg: "Solo el médico puede finalizar el turno" })
			}
		}

		const data = await prisma.appointment.update({
			where: { id: appointment.id },
			data: { status }
		})
		res.json({ msg: "Estado del turno actualizado con éxito", data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo actualizar el estado del turno")
	}
}

export const deleteAppointment = async (req: Request, res: Response) => {
	try {
		const appointment = await findOwnAppointment(req, res)
		if (!appointment) return

		// El paciente cancela; borrar el registro queda para el personal.
		if (!isStaff(currentUser(req))) {
			return res.status(403).json({ msg: "No autorizado" })
		}

		await prisma.appointment.delete({ where: { id: appointment.id } })
		res.json({ msg: "Turno eliminado con éxito", data: appointment.id })
	} catch (error) {
		sendError(res, error, "Error, no se pudo eliminar el turno")
	}
}

export const getOccupiedSlots = async (req: Request, res: Response) => {
	const providerId = parseInt(req.params.provider_id)
	const date = req.query.date as string

	if (isNaN(providerId) || typeof date !== "string" || !DATE_REGEX.test(date)) {
		return res.status(400).json({ msg: "Médico o fecha inválidos" })
	}

	try {
		const provider = await prisma.provider.findUnique({
			where: {
				id: providerId
			},
			include: {
				Appointment: {
					where: {
						date,
						status: { not: "cancelado" }
					}
				}
			}
		})
		if (!provider) {
			return res.status(404).json({ msg: "Proveedor no encontrado" })
		}

		const occupiedSlots = calculateSlots(provider, date)

		res.json({
			msg: "Turnos ocupados recuperados con éxito",
			data: occupiedSlots
		})
	} catch (error) {
		sendError(res, error, "Error, no se pudieron recuperar los turnos ocupados")
	}
}

const calculateSlots = (
	provider: Provider & { Appointment: Appointment[] },
	dateStr: string
) => {
	if (!provider.Appointment.length) {
		return []
	}

	const dateArr = dateStr.split("-")
	const year = parseInt(dateArr[0])
	const month = parseInt(dateArr[1]) - 1
	const day = parseInt(dateArr[2])
	const date = new Date(year, month, day)

	const daysOfWeek = [
		"sunday",
		"monday",
		"tuesday",
		"wednesday",
		"thursday",
		"friday",
		"saturday"
	] as const
	type DaysOfTheWeek = (typeof daysOfWeek)[number]
	const currentDayName = daysOfWeek[date.getDay()] as DaysOfTheWeek

	const providerWholeShift = JSON.parse(provider.shifts) as Shifts

	const shifts = providerWholeShift[currentDayName].shifts

	const slots = new Map<string, boolean>()

	shifts.forEach((shift) => {
		const from = shift.from
		const to = shift.to - 1
		let current = from
		while (current <= to) {
			for (let i = 0; i < 60; i += 5) {
				const mins = i < 10 ? `0${i}` : i
				const time = `${current}:${mins}`
				slots.set(time, true)
			}
			current++
		}
	})

	provider.Appointment.forEach((app) => {
		const { time, duration } = app

		const timeArr = time.split(":")
		const hour = parseInt(timeArr[0])
		const mins = parseInt(timeArr[1])

		const durationInSlots = duration / 5

		let current = hour
		let currentMins = mins
		let slotsToBook = durationInSlots

		while (slotsToBook > 0) {
			const mins = currentMins < 10 ? `0${currentMins}` : currentMins
			const time = `${current}:${mins}`

			slots.set(time, false)
			currentMins += 5
			if (currentMins >= 60) {
				currentMins = 0
				current++
			}
			slotsToBook--
		}
	})

	const occupiedSlots: string[] = []
	for (const [key, value] of slots.entries()) {
		if (!value) {
			occupiedSlots.push(key)
		}
	}

	return occupiedSlots
}

type Shift = { from: number; to: number }
type Shifts = {
	monday: {
		available: boolean
		shifts: Shift[]
	}
	tuesday: {
		available: boolean
		shifts: Shift[]
	}
	wednesday: {
		available: boolean
		shifts: Shift[]
	}
	thursday: {
		available: boolean
		shifts: Shift[]
	}
	friday: {
		available: boolean
		shifts: Shift[]
	}
	saturday: {
		available: boolean
		shifts: Shift[]
	}
	sunday: {
		available: boolean
		shifts: Shift[]
	}
}

/** "2026-12-15" -> "lunes 15 de diciembre de 2026". */
export const formatDateEs = (date: string) => {
	const [y, m, d] = date.split("-").map(Number)
	if (!y || !m || !d) return date
	return new Intl.DateTimeFormat("es-AR", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC"
	})
		.format(new Date(Date.UTC(y, m - 1, d)))
		.replace(",", "")
}

const sendAppointmentCreationEmail = async (appointment: Appointment) => {
	const patient = await prisma.patient.findUnique({
		where: {
			id: appointment.patientId
		},
		include: {
			user: {
				select: {
					email: true
				}
			}
		}
	})

	const provider = await prisma.provider.findUnique({
		where: {
			id: appointment.providerId
		},
		select: {
			name: true
		}
	})
	if (patient && patient.user?.email) {
		await sendEmail(
			patient.user.email,
			"Su turno en Salud Online Solidaria",
			"appointment_created",
			{
				nombre: patient.name,
				medico: provider?.name || "su médico",
				fecha: formatDateEs(appointment.date),
				hora: appointment.time,
				app_url: process.env.PATIENT_APP_URL || "https://tesis-7gu6.vercel.app"
			}
		)
	} else {
		console.error("No se pudo enviar el correo: el paciente no se encontró.")
	}
}
