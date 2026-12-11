import { Request, Response } from "express"
import * as repo from "../repos/patient"
import { isStaff, currentUser } from "../middlewares/auth"
import { sendError } from "./errors"

export const getAll = async (_req: Request, res: Response) => {
	try {
		const data = await repo.getAllPatients()
		res.json({ data })
	} catch (error) {
		sendError(res, error, "Error, no se pudo traer los pacientes")
	}
}

export const getPatientById = async (req: Request, res: Response) => {
	const patientId = parseInt(req.params.id)
	try {
		const data = await repo.getPatientById(patientId)

		res.json({ msg: "Paciente buscado con exito", data })
	} catch (error) {
		sendError(res, error, "Error, intente nuevamente")
	}
}

export const getPatientByIdWithAppointments = async (
	req: Request,
	res: Response
) => {
	const patientId = parseInt(req.params.id)
	try {
		const data = await repo.getPatientByIdWithAppointments(patientId)

		res.json({ msg: "Paciente buscado con exito", data })
	} catch (error) {
		sendError(res, error, "Error, intente nuevamente")
	}
}

export const addPatient = async (req: Request, res: Response) => {
	const { email, name, dni, dob, phoneNumber, emr } = req.body

	if (!email || !name || !dni || !dob) {
		return res.status(400).json({ msg: "Faltan datos obligatorios" })
	}

	try {
		// Sin contraseña: el paciente recibe la inicial de DEFAULT_PATIENT_PASSWORD.
		const patientData = await repo.addPatient({
			email,
			password: "",
			role: "patient",
			name,
			dni,
			dob,
			phoneNumber,
			emr: emr || "",
			created_at: new Date()
		})
		res.json({ msg: "Paciente agregado con exito", data: patientData.id })
	} catch (error) {
		sendError(res, error, "Error inesperado. Intente de nuevo mas tarde")
	}
}

export const updatePatient = async (req: Request, res: Response) => {
	const patientId = parseInt(req.params.id)
	const { name, dni, dob, phoneNumber, emr } = req.body

	try {
		const data = await repo.updatePatient(patientId, {
			name,
			dni,
			dob,
			phoneNumber,
			// La historia clínica solo la edita el personal: un paciente no puede
			// modificar lo que registró su médico.
			...(isStaff(currentUser(req)) ? { emr } : {})
		})
		res.json({ msg: "Paciente actualizado con exito", data })
	} catch (error) {
		sendError(res, error, "Error inesperado al actualizar el paciente")
	}
}

export const updateEmr = async (req: Request, res: Response) => {
	const patientId = parseInt(req.params.id)
	const { emr } = req.body

	if (typeof emr !== "string") {
		return res.status(400).json({ msg: "Historia clínica inválida" })
	}

	try {
		const data = await repo.updateEmr(patientId, emr)
		res.json({ msg: "Informe del paciente actualizado con exito", data })
	} catch (error) {
		sendError(res, error, "Error inesperado al actualizar el informe.")
	}
}

export const deletePatient = async (req: Request, res: Response) => {
	const patientId = parseInt(req.params.id)
	try {
		await repo.deletePatient(patientId)
		res.json({ msg: "Paciente eliminado con exito!", data: patientId })
	} catch (error) {
		sendError(res, error, "Error inesperado al eliminar el paciente")
	}
}
