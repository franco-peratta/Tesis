import { describe, it, expect } from 'vitest'
import { sortAppointments } from '../Appointments/utils'
import { formatDob } from '../Patient/utils'

const a = (date: string, time: string, status: string) => ({ date, time, status })

describe('sortAppointments', () => {
  it('puts active appointments first, nearest first, then closed ones newest first', () => {
    const sorted = sortAppointments([
      a('2026-10-14', '09:00', 'terminado'),
      a('2026-12-16', '15:00', 'espera'),
      a('2026-11-20', '14:00', 'cancelado'),
      a('2026-12-11', '10:00', 'en_progreso'),
      a('2026-12-02', '16:00', 'terminado'),
    ])
    expect(sorted.map((x) => x.date + ' ' + x.status)).toEqual([
      '2026-12-11 en_progreso',
      '2026-12-16 espera',
      '2026-12-02 terminado',
      '2026-11-20 cancelado',
      '2026-10-14 terminado',
    ])
  })

  it('orders by time within the same day and does not mutate the input', () => {
    const input = [a('2026-12-14', '11:00', 'espera'), a('2026-12-14', '09:30', 'espera')]
    expect(sortAppointments(input).map((x) => x.time)).toEqual(['09:30', '11:00'])
    expect(input[0].time).toBe('11:00')
  })
})

describe('formatDob', () => {
  it('formats the current YYYY-MM-DD format in Spanish', () => {
    expect(formatDob('1987-03-14')).toBe('14 de marzo de 1987')
  })

  it('reads old DD/MM/YYYY records', () => {
    expect(formatDob('20/06/1995')).toBe('20 de junio de 1995')
  })

  it('returns unknown values unchanged', () => {
    expect(formatDob('sin dato')).toBe('sin dato')
  })
})
