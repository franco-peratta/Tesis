import { EventEmitter } from 'events'
import { loginRateLimit, requestRateLimit } from '../middlewares/rateLimit'

const makeRes = () => {
  const res: any = new EventEmitter()
  res.statusCode = 200
  res.status = jest.fn((code: number) => {
    res.statusCode = code
    return res
  })
  res.send = jest.fn(() => res)
  res.setHeader = jest.fn()
  return res
}

const attempt = (limiter: ReturnType<typeof loginRateLimit>, ip: string, result: number) => {
  const res = makeRes()
  const next = jest.fn(() => {
    res.statusCode = result
    res.emit('finish')
  })
  limiter({ ip } as any, res, next)
  return { res, next }
}

describe('loginRateLimit', () => {
  it('blocks an IP after too many failed logins', () => {
    const limiter = loginRateLimit({ maxAttempts: 3 })
    for (let i = 0; i < 3; i++) attempt(limiter, '1.1.1.1', 401)

    const { res, next } = attempt(limiter, '1.1.1.1', 200)

    expect(next).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(429)
  })

  it('does not affect other IPs', () => {
    const limiter = loginRateLimit({ maxAttempts: 3 })
    for (let i = 0; i < 3; i++) attempt(limiter, '1.1.1.1', 401)

    const { next } = attempt(limiter, '2.2.2.2', 200)
    expect(next).toHaveBeenCalled()
  })

  it('resets the counter after a successful login', () => {
    const limiter = loginRateLimit({ maxAttempts: 3 })
    attempt(limiter, '1.1.1.1', 401)
    attempt(limiter, '1.1.1.1', 401)
    attempt(limiter, '1.1.1.1', 200)
    attempt(limiter, '1.1.1.1', 401)
    attempt(limiter, '1.1.1.1', 401)

    const { next } = attempt(limiter, '1.1.1.1', 200)
    expect(next).toHaveBeenCalled()
  })
})

describe('requestRateLimit', () => {
  it('corta después del máximo de pedidos por IP, sean exitosos o no', () => {
    const limit = requestRateLimit({ maxRequests: 2, windowMs: 60000 })
    const req: any = { ip: '1.2.3.4' }
    const next = jest.fn()
    limit(req, makeRes(), next)
    limit(req, makeRes(), next)
    const res = makeRes()
    limit(req, res, next)
    expect(next).toHaveBeenCalledTimes(2)
    expect(res.status).toHaveBeenCalledWith(429)
    // Otra IP no se ve afectada.
    limit({ ip: '5.6.7.8' } as any, makeRes(), next)
    expect(next).toHaveBeenCalledTimes(3)
  })
})
