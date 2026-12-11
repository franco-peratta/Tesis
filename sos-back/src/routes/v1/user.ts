import express from "express"
const router = express.Router()

import {
	changePassword,
	deleteUser,
	getAll,
	getUserById,
	updateUser
} from "../../controllers/user"
import { ROLES, requireRole, requireSelf } from "../../middlewares/auth"

// El listado de usuarios (sin contraseñas) es solo para el administrador.
router.get("/", requireRole(ROLES.admin), getAll)

router.get("/:id", requireSelf, getUserById)

router.put("/:id", requireSelf, updateUser)

router.put("/:id/password", requireSelf, changePassword)

router.delete("/:id", requireSelf, deleteUser)

export default router
