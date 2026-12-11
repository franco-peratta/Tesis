import express from "express"
const router = express.Router()

import {
	addAppointment,
	getAll,
	getAppointmentById,
	getAppointmentsByPatientId,
	getAppointmentsByProviderId,
	updateAppointmentStatus,
	deleteAppointment,
	updateAppointment,
	getOccupiedSlots
} from "../../controllers/appointment"
import {
	ROLES,
	requireAdminOrSelf,
	requireRole,
	requireStaffOrSelf
} from "../../middlewares/auth"

const adminOnly = requireRole(ROLES.admin)

// Crear, ver un turno, cambiar su estado y borrarlo: el controlador comprueba
// que quien opera sea parte del turno (o admin).
router.post("/", addAppointment)

router.get("/slots/:provider_id", getOccupiedSlots)

router.get("/patient/:id", requireStaffOrSelf, getAppointmentsByPatientId)

router.get("/provider/:id", requireAdminOrSelf, getAppointmentsByProviderId)

router.get("/:id", getAppointmentById)

router.get("/", adminOnly, getAll)

router.put("/:id", adminOnly, updateAppointment)

router.patch("/:id", updateAppointmentStatus)

router.delete("/:id", deleteAppointment)

export default router
