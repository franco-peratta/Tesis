import express from "express"
const router = express.Router()

import {
	addPatient,
	getAll,
	getPatientById,
	updatePatient,
	updateEmr,
	deletePatient,
	getPatientByIdWithAppointments
} from "../../controllers/patient"
import {
	ROLES,
	requireRole,
	requireStaffOrSelf
} from "../../middlewares/auth"

const staff = requireRole(ROLES.provider, ROLES.admin)

// Los médicos comparten el listado de pacientes (cualquier voluntario puede
// atender a cualquiera). Un paciente solo accede a sus propios datos.
router.post("/", staff, addPatient)

router.get("/:id", requireStaffOrSelf, getPatientById)

router.get("/:id/appointments", requireStaffOrSelf, getPatientByIdWithAppointments)

router.get("/", staff, getAll)

router.put("/:id", requireStaffOrSelf, updatePatient)

router.patch("/:id/emr", staff, updateEmr)

router.delete("/:id", requireRole(ROLES.admin), deletePatient)

export default router
