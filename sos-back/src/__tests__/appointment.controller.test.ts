import { Request } from 'express'
import { prisma } from '../config/db'
import {
  addAppointment,
  deleteAppointment,
  getAppointmentById,
  updateAppointmentStatus,
} from '../controllers/appointment'
import { getById } from '../repos/appointment'

jest.mock('../config/db', () => ({
  prisma: {
    appointment: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    patient: { findUnique: jest.fn() },
    provider: { findUnique: jest.fn() },
  },
}))
jest.mock('../repos/appointment')
jest.mock('../email', () => ({ sendEmail: jest.fn() }))

const mockPrisma = prisma as unknown as {
  appointment: Record<'create' | 'findMany' | 'findUnique' | 'update' | 'delete', jest.Mock>
  patient: { findUnique: jest.Mock }
  provider: { findUnique: jest.Mock }
}
const mockGetById = getById as jest.MockedFunction<typeof getById>

const patient = { id: 1, role: 'patient' }
const otherPatient = { id: 5, role: 'patient' }
const provider = { id: 2, role: 'provider' }
const admin = { id: 3, role: 'admin' }
const appointment = { id: 'a1', patientId: 1, providerId: 2, date: '2026-12-20', time: '10:00', status: 'espera' }

const makeRes = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
})

beforeEach(() => {
  jest.clearAllMocks()
  mockPrisma.appointment.findMany.mockResolvedValue([])
  mockPrisma.appointment.create.mockResolvedValue({ ...appointment })
  mockPrisma.patient.findUnique.mockResolvedValue(null)
})

describe('addAppointment', () => {
  const body = { date: '2026-12-20', time: '10:00', providerId: 2, patientId: 99, status: 'terminado' }

  it('books the turn for the logged-in patient, whatever patientId says', async () => {
    const req = { body, user: patient } as unknown as Request
    await addAppointment(req, makeRes() as any)

    const { data } = mockPrisma.appointment.create.mock.calls[0][0]
    expect(data.patient.connect.id).toBe(1)
    expect(data.provider.connect.id).toBe(2)
  })

  it('ignores the status sent by the client', async () => {
    const req = { body, user: patient } as unknown as Request
    await addAppointment(req, makeRes() as any)

    expect(mockPrisma.appointment.create.mock.calls[0][0].data.status).toBe('espera')
  })

  it('books in the logged-in provider agenda, whatever providerId says', async () => {
    const req = { body: { ...body, providerId: 77 }, user: provider } as unknown as Request
    await addAppointment(req, makeRes() as any)

    const { data } = mockPrisma.appointment.create.mock.calls[0][0]
    expect(data.provider.connect.id).toBe(2)
    expect(data.patient.connect.id).toBe(99)
  })

  it('lets the admin book for any provider and patient', async () => {
    const req = { body: { ...body, providerId: 77 }, user: admin } as unknown as Request
    await addAppointment(req, makeRes() as any)

    const { data } = mockPrisma.appointment.create.mock.calls[0][0]
    expect(data.provider.connect.id).toBe(77)
    expect(data.patient.connect.id).toBe(99)
  })

  it('answers 409 when the slot overlaps another appointment', async () => {
    // 09:45 + 30 minutos se superpone con un turno a las 10:00.
    mockPrisma.appointment.findMany.mockResolvedValue([{ id: 'otro', time: '9:45', duration: 30 }])
    const req = { body, user: patient } as unknown as Request
    const res = makeRes()
    await addAppointment(req, res as any)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(mockPrisma.appointment.create).not.toHaveBeenCalled()
  })

  it('allows a turn that starts right when the previous one ends', async () => {
    mockPrisma.appointment.findMany.mockResolvedValue([{ id: 'otro', time: '09:30', duration: 30 }])
    const req = { body, user: patient } as unknown as Request
    await addAppointment(req, makeRes() as any)

    expect(mockPrisma.appointment.create).toHaveBeenCalled()
  })

  it('rejects malformed dates', async () => {
    const req = { body: { ...body, date: 'mañana' }, user: patient } as unknown as Request
    const res = makeRes()
    await addAppointment(req, res as any)

    expect(res.status).toHaveBeenCalledWith(400)
  })
})

describe('getAppointmentById', () => {
  it('hides other patients appointments', async () => {
    mockGetById.mockResolvedValue(appointment as any)
    const req = { params: { id: 'a1' }, user: otherPatient } as unknown as Request
    const res = makeRes()
    await getAppointmentById(req, res as any)

    expect(res.status).toHaveBeenCalledWith(403)
  })

  it('shows the appointment to its provider', async () => {
    mockGetById.mockResolvedValue(appointment as any)
    const req = { params: { id: 'a1' }, user: provider } as unknown as Request
    const res = makeRes()
    await getAppointmentById(req, res as any)

    expect(res.status).not.toHaveBeenCalled()
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: appointment }))
  })
})

describe('updateAppointmentStatus', () => {
  beforeEach(() => mockPrisma.appointment.findUnique.mockResolvedValue(appointment))

  it('lets the patient cancel its own appointment', async () => {
    const req = { params: { id: 'a1' }, body: { status: 'cancelado' }, user: patient } as unknown as Request
    const res = makeRes()
    await updateAppointmentStatus(req, res as any)

    expect(mockPrisma.appointment.update).toHaveBeenCalled()
  })

  it('does not let the patient mark it as finished', async () => {
    const req = { params: { id: 'a1' }, body: { status: 'terminado' }, user: patient } as unknown as Request
    const res = makeRes()
    await updateAppointmentStatus(req, res as any)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(mockPrisma.appointment.update).not.toHaveBeenCalled()
  })

  it('lets the patient mark it in progress when joining the call', async () => {
    const req = { params: { id: 'a1' }, body: { status: 'en_progreso' }, user: patient } as unknown as Request
    await updateAppointmentStatus(req, makeRes() as any)

    expect(mockPrisma.appointment.update).toHaveBeenCalled()
  })

  it('does not let the patient reopen a cancelled appointment', async () => {
    mockPrisma.appointment.findUnique.mockResolvedValue({ ...appointment, status: 'cancelado' })
    const req = { params: { id: 'a1' }, body: { status: 'en_progreso' }, user: patient } as unknown as Request
    const res = makeRes()
    await updateAppointmentStatus(req, res as any)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(mockPrisma.appointment.update).not.toHaveBeenCalled()
  })

  it('does not let another patient cancel it', async () => {
    const req = { params: { id: 'a1' }, body: { status: 'cancelado' }, user: otherPatient } as unknown as Request
    const res = makeRes()
    await updateAppointmentStatus(req, res as any)

    expect(res.status).toHaveBeenCalledWith(403)
  })

  it('rejects unknown statuses', async () => {
    const req = { params: { id: 'a1' }, body: { status: 'pagado' }, user: provider } as unknown as Request
    const res = makeRes()
    await updateAppointmentStatus(req, res as any)

    expect(res.status).toHaveBeenCalledWith(400)
  })
})

describe('deleteAppointment', () => {
  beforeEach(() => mockPrisma.appointment.findUnique.mockResolvedValue(appointment))

  it('does not let the patient delete the record', async () => {
    const req = { params: { id: 'a1' }, user: patient } as unknown as Request
    const res = makeRes()
    await deleteAppointment(req, res as any)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(mockPrisma.appointment.delete).not.toHaveBeenCalled()
  })

  it('lets the admin delete any appointment', async () => {
    const req = { params: { id: 'a1' }, user: admin } as unknown as Request
    const res = makeRes()
    await deleteAppointment(req, res as any)

    expect(mockPrisma.appointment.delete).toHaveBeenCalledWith({ where: { id: 'a1' } })
  })
})
