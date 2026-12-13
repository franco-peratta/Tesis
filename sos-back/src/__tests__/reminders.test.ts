import { Request } from 'express'
import { prisma } from '../config/db'
import { sendEmail } from '../email'
import { sendAppointmentReminders, tomorrowInArgentina } from '../jobs/reminders'
import { requireCronSecret } from '../routes/v1/jobs'

jest.mock('../config/db', () => ({
  prisma: { appointment: { findMany: jest.fn(), update: jest.fn() } },
}))
jest.mock('../email', () => ({ sendEmail: jest.fn() }))

const mockPrisma = prisma as unknown as { appointment: { findMany: jest.Mock; update: jest.Mock } }
const mockSendEmail = sendEmail as jest.MockedFunction<typeof sendEmail>

const appt = (id: string, email: string) => ({
  id,
  date: '2026-12-14',
  time: '10:00',
  patient: { name: 'Ana', user: { email } },
  provider: { name: 'Dra. Pérez' },
})

describe('tomorrowInArgentina', () => {
  it('usa el día de Argentina, no el de UTC', () => {
    // 02:00 UTC del 13 son las 23:00 del 12 en Argentina: mañana es el 13.
    expect(tomorrowInArgentina(new Date('2026-12-13T02:00:00Z'))).toBe('2026-12-13')
    expect(tomorrowInArgentina(new Date('2026-12-13T13:00:00Z'))).toBe('2026-12-14')
  })

  it('pasa bien de mes y de año', () => {
    expect(tomorrowInArgentina(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01')
  })
})

describe('sendAppointmentReminders', () => {
  beforeEach(() => jest.clearAllMocks())

  it('busca los turnos pendientes de mañana sin avisar y marca solo los que salieron', async () => {
    mockPrisma.appointment.findMany.mockResolvedValue([appt('a1', 'ana@x.com'), appt('a2', 'beto@x.com')])
    mockSendEmail.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

    const result = await sendAppointmentReminders(new Date('2026-12-13T13:00:00Z'))

    expect(mockPrisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { date: '2026-12-14', status: 'espera', reminderSentAt: null } })
    )
    expect(mockSendEmail).toHaveBeenCalledWith(
      'ana@x.com',
      expect.stringContaining('Recordatorio'),
      'appointment_reminder',
      expect.objectContaining({ nombre: 'Ana', medico: 'Dra. Pérez', hora: '10:00' })
    )
    expect(mockPrisma.appointment.update).toHaveBeenCalledTimes(1)
    expect(mockPrisma.appointment.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'a1' } })
    )
    expect(result).toEqual({ date: '2026-12-14', pending: 2, sent: 1 })
  })
})

describe('requireCronSecret', () => {
  const env = process.env
  afterEach(() => { process.env = env })
  const run = (authorization?: string) => {
    const req = { headers: { authorization } } as unknown as Request
    const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn() }
    const next = jest.fn()
    requireCronSecret(req, res, next)
    return { res, next }
  }

  it('queda cerrada si no hay CRON_SECRET', () => {
    process.env = { ...env, CRON_SECRET: '' }
    const { res, next } = run('Bearer algo')
    expect(res.status).toHaveBeenCalledWith(503)
    expect(next).not.toHaveBeenCalled()
  })

  it('rechaza un secreto incorrecto o ausente', () => {
    process.env = { ...env, CRON_SECRET: 'secreto-largo' }
    expect(run('Bearer otro').res.status).toHaveBeenCalledWith(401)
    expect(run(undefined).res.status).toHaveBeenCalledWith(401)
  })

  it('deja pasar con el secreto correcto', () => {
    process.env = { ...env, CRON_SECRET: 'secreto-largo' }
    expect(run('Bearer secreto-largo').next).toHaveBeenCalled()
  })
})
