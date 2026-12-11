import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { login, register } from '../controllers/auth'
import { getUserByEmail } from '../repos/user'
import { addProvider } from '../repos/provider'
import { addPatient } from '../repos/patient'
import jwt from 'jsonwebtoken'

jest.mock('../repos/user')
jest.mock('../repos/patient')
jest.mock('../repos/provider')
jest.mock('bcrypt')
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mocked.jwt.token'),
}))

const mockGetUserByEmail = getUserByEmail as jest.MockedFunction<typeof getUserByEmail>
const mockBcryptCompare = bcrypt.compare as jest.MockedFunction<typeof bcrypt.compare>
const mockAddProvider = addProvider as jest.MockedFunction<typeof addProvider>
const mockAddPatient = addPatient as jest.MockedFunction<typeof addPatient>

process.env.JWT_SECRET = 'x'.repeat(64)

const makeRes = () => ({
  status: jest.fn().mockReturnThis(),
  send: jest.fn(),
})

describe('login controller', () => {
  beforeEach(() => jest.clearAllMocks())

  it('returns 400 when email is missing', async () => {
    const req = { body: { password: 'pass123' }, hostname: 'localhost' } as Request
    const res = makeRes()
    await login(req, res as any)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.send).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('incompletos') })
    )
  })

  it('returns 400 when password is missing', async () => {
    const req = { body: { email: 'a@b.com' }, hostname: 'localhost' } as Request
    const res = makeRes()
    await login(req, res as any)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('returns 401 when user does not exist', async () => {
    const req = { body: { email: 'nobody@x.com', password: 'pass' }, hostname: 'localhost' } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue(null)
    await login(req, res as any)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.send).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Credenciales Incorrectas' })
    )
  })

  it('returns 401 when password does not match', async () => {
    const req = { body: { email: 'doc@sos.com', password: 'wrong' }, hostname: 'localhost' } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue({
      id: 1, email: 'doc@sos.com', password: 'hashed', role: 'provider',
    } as any)
    mockBcryptCompare.mockResolvedValue(false as never)
    await login(req, res as any)
    expect(res.status).toHaveBeenCalledWith(401)
  })

  it('returns token and user data on successful login', async () => {
    const req = { body: { email: 'doc@sos.com', password: 'correct' }, hostname: 'localhost' } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue({
      id: 1, email: 'doc@sos.com', password: 'hashed', role: 'provider',
    } as any)
    mockBcryptCompare.mockResolvedValue(true as never)
    await login(req, res as any)
    expect(res.send).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          token: 'mocked.jwt.token',
          user: expect.objectContaining({ email: 'doc@sos.com' }),
        }),
      })
    )
    expect((jwt.sign as jest.Mock).mock.calls[0][2]).toEqual(
      expect.objectContaining({ algorithm: 'HS512' })
    )
  })

  it('fails instead of signing when JWT_SECRET is too short', async () => {
    const original = process.env.JWT_SECRET
    process.env.JWT_SECRET = 'sos'
    const req = { body: { email: 'doc@sos.com', password: 'correct' }, hostname: 'localhost' } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue({
      id: 1, email: 'doc@sos.com', password: 'hashed', role: 'provider',
    } as any)
    mockBcryptCompare.mockResolvedValue(true as never)

    await expect(login(req, res as any)).rejects.toThrow('JWT_SECRET')
    expect(jwt.sign).not.toHaveBeenCalled()
    process.env.JWT_SECRET = original
  })
})

describe('register controller', () => {
  beforeEach(() => jest.clearAllMocks())

  const validBody = {
    email: 'nuevo@sos.com',
    password: 'plain-pass',
    name: 'Paciente Nuevo',
    dni: '30111222',
    dob: '1990-01-01',
    phoneNumber: '2914628934',
  }

  it('always creates a patient, even when the body asks for provider', async () => {
    const req = { body: { ...validBody, role: 'provider' } } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue(null)
    mockAddPatient.mockResolvedValue({ id: 7 } as any)

    await register(req, res as any)

    // Antes el registro público aceptaba el rol "provider": cualquiera podía
    // darse de alta como médico y leer todas las historias clínicas.
    expect(mockAddProvider).not.toHaveBeenCalled()
    expect(mockAddPatient).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'nuevo@sos.com', role: 'patient' })
    )
    expect(res.status).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(201)
  })

  it('passes the plain password to addPatient so it is hashed exactly once', async () => {
    const req = { body: validBody } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue(null)
    mockAddPatient.mockResolvedValue({ id: 7 } as any)

    await register(req, res as any)

    expect(mockAddPatient).toHaveBeenCalledWith(
      expect.objectContaining({ password: 'plain-pass' })
    )
    expect(bcrypt.hash).not.toHaveBeenCalled()
  })

  it('rejects passwords shorter than 8 characters', async () => {
    const req = { body: { ...validBody, password: 'corta' } } as Request
    const res = makeRes()

    await register(req, res as any)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(mockAddPatient).not.toHaveBeenCalled()
  })

  it('returns 409 when the email is already taken', async () => {
    const req = { body: { ...validBody, email: 'cami@mail.com' } } as Request
    const res = makeRes()
    mockGetUserByEmail.mockResolvedValue({ id: 1, email: 'cami@mail.com' } as any)

    await register(req, res as any)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(mockAddPatient).not.toHaveBeenCalled()
  })
})
