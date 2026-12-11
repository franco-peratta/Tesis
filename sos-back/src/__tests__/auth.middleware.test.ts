import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import {
  auth,
  requireAdminOrSelf,
  requireRole,
  requireSelf,
  requireStaffOrSelf,
} from '../middlewares/auth'
import { getUserById } from '../repos/user'

jest.mock('jsonwebtoken')
jest.mock('../repos/user')

const mockGetUserById = getUserById as jest.MockedFunction<typeof getUserById>
const mockVerify = jwt.verify as jest.MockedFunction<typeof jwt.verify>

process.env.JWT_SECRET = 'x'.repeat(64)

describe('auth middleware', () => {
  let mockReq: Partial<Request> & { user?: any }
  let mockRes: { status: jest.Mock; send: jest.Mock }
  let mockNext: NextFunction

  beforeEach(() => {
    jest.clearAllMocks()
    mockReq = { header: jest.fn() }
    mockRes = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    }
    mockNext = jest.fn()
  })

  it('returns 401 when Authorization header is absent', async () => {
    ;(mockReq.header as jest.Mock).mockReturnValue(undefined)
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(401)
    expect(mockRes.send).toHaveBeenCalledWith({ error: 'Authentication failed' })
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('returns 401 when token is malformed', async () => {
    ;(mockReq.header as jest.Mock).mockReturnValue('Bearer badtoken')
    mockVerify.mockImplementation(() => { throw new Error('invalid signature') })
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(401)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('returns 401 when user no longer exists in database', async () => {
    ;(mockReq.header as jest.Mock).mockReturnValue('Bearer validtoken')
    mockVerify.mockReturnValue({ id: 99 } as any)
    mockGetUserById.mockResolvedValue(null as any)
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(401)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('calls next and attaches user to request when token is valid', async () => {
    const fakeUser = { id: 1, email: 'doc@sos.com', role: 'provider' }
    ;(mockReq.header as jest.Mock).mockReturnValue('Bearer validtoken')
    mockVerify.mockReturnValue({ id: 1 } as any)
    mockGetUserById.mockResolvedValue(fakeUser as any)
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockNext).toHaveBeenCalled()
    expect(mockReq.user).toEqual(fakeUser)
    expect(mockRes.status).not.toHaveBeenCalled()
  })

  it('only accepts HS512 tokens', async () => {
    ;(mockReq.header as jest.Mock).mockReturnValue('Bearer validtoken')
    mockVerify.mockReturnValue({ id: 1 } as any)
    mockGetUserById.mockResolvedValue({ id: 1 } as any)
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockVerify.mock.calls[0][2]).toEqual(
      expect.objectContaining({ algorithms: ['HS512'] })
    )
  })

  it('rejects every token when JWT_SECRET is missing', async () => {
    const original = process.env.JWT_SECRET
    delete process.env.JWT_SECRET
    ;(mockReq.header as jest.Mock).mockReturnValue('Bearer validtoken')
    mockVerify.mockReturnValue({ id: 1 } as any)
    await auth(mockReq as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(401)
    expect(mockNext).not.toHaveBeenCalled()
    process.env.JWT_SECRET = original
  })
})

describe('requireSelf middleware', () => {
  let mockRes: { status: jest.Mock; send: jest.Mock }
  let mockNext: NextFunction

  beforeEach(() => {
    jest.clearAllMocks()
    mockRes = { status: jest.fn().mockReturnThis(), send: jest.fn() }
    mockNext = jest.fn()
  })

  it('returns 403 when acting on a different user', async () => {
    const req = { params: { id: '2' }, user: { id: 1, role: 'patient' } }
    requireSelf(req as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(403)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('returns 400 when the id is not a number', async () => {
    const req = { params: { id: 'abc' }, user: { id: 1, role: 'patient' } }
    requireSelf(req as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(400)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('returns 403 when there is no authenticated user', async () => {
    const req = { params: { id: '1' } }
    requireSelf(req as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(403)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('calls next when acting on your own record', async () => {
    const req = { params: { id: '1' }, user: { id: 1, role: 'patient' } }
    requireSelf(req as any, mockRes as any, mockNext)
    expect(mockNext).toHaveBeenCalled()
    expect(mockRes.status).not.toHaveBeenCalled()
  })
})

describe('role middlewares', () => {
  let mockRes: { status: jest.Mock; send: jest.Mock }
  let mockNext: NextFunction
  const patient = { id: 1, role: 'patient' }
  const provider = { id: 2, role: 'provider' }
  const admin = { id: 3, role: 'admin' }

  beforeEach(() => {
    mockRes = { status: jest.fn().mockReturnThis(), send: jest.fn() }
    mockNext = jest.fn()
  })

  it('requireRole lets the listed roles through', () => {
    requireRole('provider', 'admin')({ user: admin } as any, mockRes as any, mockNext)
    expect(mockNext).toHaveBeenCalled()
  })

  it('requireRole answers 403 to other roles', () => {
    requireRole('provider', 'admin')({ user: patient } as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(403)
    expect(mockNext).not.toHaveBeenCalled()
  })

  it('requireStaffOrSelf blocks a patient reading another patient', () => {
    const req = { params: { id: '9' }, user: patient }
    requireStaffOrSelf(req as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(403)
  })

  it('requireStaffOrSelf lets a patient read itself and a provider read anyone', () => {
    requireStaffOrSelf({ params: { id: '1' }, user: patient } as any, mockRes as any, mockNext)
    requireStaffOrSelf({ params: { id: '9' }, user: provider } as any, mockRes as any, mockNext)
    expect(mockNext).toHaveBeenCalledTimes(2)
  })

  it('requireAdminOrSelf blocks a provider editing another provider', () => {
    requireAdminOrSelf({ params: { id: '9' }, user: provider } as any, mockRes as any, mockNext)
    expect(mockRes.status).toHaveBeenCalledWith(403)
  })

  it('requireAdminOrSelf lets the admin edit any provider', () => {
    requireAdminOrSelf({ params: { id: '9' }, user: admin } as any, mockRes as any, mockNext)
    expect(mockNext).toHaveBeenCalled()
  })
})
