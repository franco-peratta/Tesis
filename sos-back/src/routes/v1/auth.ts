import express from "express"
import { login, register } from "../../controllers/auth"
import { loginRateLimit } from "../../middlewares/rateLimit"

const router = express.Router()

router.post("/login", loginRateLimit(), login)
router.post("/register", register)

export default router
