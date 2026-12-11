import express from "express"
const router = express.Router()

import {
	addProvider,
	getAll,
	getProviderById,
	updateProvider,
	deleteProvider
} from "../../controllers/provider"
import { ROLES, requireAdminOrSelf, requireRole } from "../../middlewares/auth"

const adminOnly = requireRole(ROLES.admin)

// Los médicos los da de alta y de baja el administrador. Cualquier usuario
// autenticado puede listarlos (los pacientes eligen médico al pedir turno),
// pero solo con los datos públicos.
router.post("/", adminOnly, addProvider)

router.get("/:id", getProviderById)

router.get("/", getAll)

router.put("/:id", requireAdminOrSelf, updateProvider)

router.delete("/:id", adminOnly, deleteProvider)

export default router
