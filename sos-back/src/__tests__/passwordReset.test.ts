import { Request } from 'express'
import crypto from 'crypto'
import { forgotPassword, resetPassword, FORGOT_PASSWORD_MESSAGE } from '../controllers/auth'
import { getUserByEmail } from '../repos/user'
import { createResetToken, getResetToken, resetPasswordWithToken } from '../repos/passwordReset'
import { sendEmail } from '../email'
import { renderTemplate } from '../email'

jest.mock('../repos/user')
jest.mock('../repos/patient')
jest.mock('../repos/passwordReset')
jest.mock('../email', () => ({
  sendEmail: jest.fn().mockResolvedValue(true),
  renderTemplate: jest.requireActual('../email').renderTemplate,
}))

const mockGetUserByEmail = getUserByEmail as jest.MockedFunction<typeof getUserByEmail>
const mockCreate = createResetToken as jest.MockedFunction<typeof createResetToken>
const mockGet = getResetToken as jest.MockedFunction<typeof getResetToken>
const mockReset = resetPasswordWithToken as jest.MockedFunction<typeof resetPasswordWithToken>
const mockSendEmail = sendEmail as jest.MockedFunction<typeof sendEmail>

const makeRes = () => ({ status: jest.fn().mockReturnThis(), send: jest.fn() })
const req = (body: object) => ({ body } as Request)
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex')

describe('forgotPassword', () => {
  beforeEach(() => jest.clearAllMocks())

  it('rechaza un email inválido', async () => {
    const res = makeRes()
    await forgotPassword(req({ email: 'no-es-mail' }), res as any)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('responde lo mismo si el correo no existe y no manda nada', async () => {
    mockGetUserByEmail.mockResolvedValue(null)
    const res = makeRes()
    await forgotPassword(req({ email: 'nadie@x.com' }), res as any)
    expect(res.send).toHaveBeenCalledWith({ message: FORGOT_PASSWORD_MESSAGE })
    expect(mockCreate).not.toHaveBeenCalled()
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('no manda enlaces a médicos ni administradores', async () => {
    mockGetUserByEmail.mockResolvedValue({ id: 2, email: 'doc@x.com', role: 'provider' } as any)
    const res = makeRes()
    await forgotPassword(req({ email: 'doc@x.com' }), res as any)
    expect(res.send).toHaveBeenCalledWith({ message: FORGOT_PASSWORD_MESSAGE })
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('a un paciente le guarda el hash del token y le manda el token en el enlace', async () => {
    mockGetUserByEmail.mockResolvedValue({ id: 7, email: 'ana@x.com', role: 'patient' } as any)
    const res = makeRes()
    await forgotPassword(req({ email: 'ana@x.com' }), res as any)

    expect(res.send).toHaveBeenCalledWith({ message: FORGOT_PASSWORD_MESSAGE })
    const [userId, tokenHash, expiresAt] = mockCreate.mock.calls[0]
    expect(userId).toBe(7)
    const link = (mockSendEmail.mock.calls[0][3] as any).link as string
    const token = new URL(link).searchParams.get('token') as string
    expect(link).toContain('/restablecer-contrasena?token=')
    expect(tokenHash).toBe(sha256(token))
    expect(tokenHash).not.toBe(token)
    const minutes = (expiresAt.getTime() - Date.now()) / 60000
    expect(minutes).toBeGreaterThan(55)
    expect(minutes).toBeLessThanOrEqual(60)
  })
})

describe('resetPassword', () => {
  beforeEach(() => jest.clearAllMocks())

  it('rechaza una contraseña corta', async () => {
    const res = makeRes()
    await resetPassword(req({ token: 'abc', password: 'corta' }), res as any)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(mockReset).not.toHaveBeenCalled()
  })

  it('rechaza un enlace inexistente o vencido', async () => {
    mockGet.mockResolvedValueOnce(null)
    const res1 = makeRes()
    await resetPassword(req({ token: 'abc', password: 'nueva-clave-1' }), res1 as any)
    expect(res1.status).toHaveBeenCalledWith(400)

    mockGet.mockResolvedValueOnce({ userId: 7, expiresAt: new Date(Date.now() - 1000) } as any)
    const res2 = makeRes()
    await resetPassword(req({ token: 'abc', password: 'nueva-clave-1' }), res2 as any)
    expect(res2.status).toHaveBeenCalledWith(400)
    expect(mockReset).not.toHaveBeenCalled()
  })

  it('cambia la contraseña con un enlace válido, buscándolo por su hash', async () => {
    mockGet.mockResolvedValue({ userId: 7, expiresAt: new Date(Date.now() + 60000) } as any)
    const res = makeRes()
    await resetPassword(req({ token: 'abc', password: 'nueva-clave-1' }), res as any)
    expect(mockGet).toHaveBeenCalledWith(sha256('abc'))
    expect(mockReset).toHaveBeenCalledWith(7, 'nueva-clave-1')
    expect(res.status).not.toHaveBeenCalled()
  })
})

describe('plantilla de recuperación', () => {
  it('incluye el enlace y los minutos de validez', () => {
    const html = renderTemplate('password_reset', { link: 'https://app/x?token=t', minutos: 60 })
    expect(html).toContain('https://app/x?token=t')
    expect(html).toContain('60 minutos')
  })
})
