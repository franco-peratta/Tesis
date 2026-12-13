import { renderTemplate, sendEmail } from '../email'
import { formatDateEs } from '../controllers/appointment'

jest.mock('../config/db', () => ({ prisma: {} }))

const fetchMock = jest.fn()
const env = process.env

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
  process.env = { ...env, BREVO_API_KEY: 'test-key', EMAIL_ADDRESS: 'sos@ejemplo.com' }
  jest.spyOn(console, 'log').mockImplementation(() => {})
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  process.env = env
  jest.restoreAllMocks()
})

const data = {
  nombre: 'Ana',
  medico: 'Dra. Pérez',
  fecha: 'martes, 15 de diciembre de 2026',
  hora: '10:30',
  app_url: 'https://app.ejemplo.com',
}

describe('sendEmail (API HTTP de Brevo)', () => {
  it('envía por HTTPS a Brevo con la clave, el remitente y el HTML armado', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ messageId: 'm1' }) })

    await expect(sendEmail('ana@ejemplo.com', 'Su turno', 'appointment_created', data)).resolves.toBe(true)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(init.method).toBe('POST')
    expect(init.headers['api-key']).toBe('test-key')
    const body = JSON.parse(init.body)
    expect(body.sender.email).toBe('sos@ejemplo.com')
    expect(body.to).toEqual([{ email: 'ana@ejemplo.com' }])
    expect(body.subject).toBe('Su turno')
    expect(body.htmlContent).toContain('martes, 15 de diciembre de 2026')
    expect(body.htmlContent).toContain('10:30')
    expect(body.htmlContent).toContain('https://app.ejemplo.com')
    expect(body.htmlContent).toMatch(/contraseña, ingrese su número de\s+DNI/)
  })

  it('no intenta enviar si falta la clave de Brevo', async () => {
    delete process.env.BREVO_API_KEY
    await sendEmail('ana@ejemplo.com', 'Su turno', 'appointment_created', data)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('no lanza si Brevo responde con error', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401, text: async () => 'unauthorized' })
    await expect(sendEmail('ana@ejemplo.com', 'Su turno', 'appointment_created', data)).resolves.toBe(false)
  })

  it('no lanza si falla la conexión', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))
    await expect(sendEmail('ana@ejemplo.com', 'Su turno', 'appointment_created', data)).resolves.toBe(false)
  })
})

describe('plantilla de turno creado', () => {
  it('escapa los datos y no deja variables sin reemplazar', () => {
    const html = renderTemplate('appointment_created', { ...data, nombre: '<a href="x">Ana</a>' })
    expect(html).not.toContain('<a href="x">')
    expect(html).toContain('&lt;a href=&quot;x&quot;&gt;Ana')
    expect(html).not.toMatch(/\{\{\w+\}\}/)
  })
})

describe('formatDateEs', () => {
  it('escribe la fecha en español sin correrse de día', () => {
    expect(formatDateEs('2026-12-15')).toBe('martes 15 de diciembre de 2026')
    expect(formatDateEs('2026-01-01')).toBe('jueves 1 de enero de 2026')
  })

  it('devuelve el texto original si no es una fecha', () => {
    expect(formatDateEs('mañana')).toBe('mañana')
  })
})
