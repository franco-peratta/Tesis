import express from "express"
import { forgotPassword, login, register, resetPassword } from "../../controllers/auth"
import { loginRateLimit, requestRateLimit } from "../../middlewares/rateLimit"

const router = express.Router()

router.post("/login", loginRateLimit(), login)
router.post("/register", register)
router.post("/forgot-password", requestRateLimit({ maxRequests: 5 }), forgotPassword)
router.post("/reset-password", requestRateLimit({ maxRequests: 10 }), resetPassword)

export default router
