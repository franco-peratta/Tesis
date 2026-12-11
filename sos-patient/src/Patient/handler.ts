import { http } from "../http"
import { Patient } from "./model"

export const getPatientById = async (patientId: string) => {
	return http<Patient>("GET", `/patient/${patientId}`)
}

export const changePassword = async (
	userId: string,
	currentPassword: string,
	newPassword: string
) => {
	return http("PUT", `/user/${userId}/password`, {
		params: { currentPassword, newPassword }
	})
}

export const updatePatient = async (patient: Partial<Patient>) => {
	return http<Patient>("PUT", `/patient/${patient.id}`, { params: patient })
}
