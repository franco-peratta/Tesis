import express from "express"
import { getStats } from "../../controllers/stats"
import { ROLES, requireRole } from "../../middlewares/auth"

const router = express.Router()

// El tablero lo ven los médicos y el administrador; los pacientes no.
router.get("/", requireRole(ROLES.provider, ROLES.admin), getStats)

export default router
