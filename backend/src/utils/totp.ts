import crypto from 'crypto'

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP_SECONDS = 30
const DIGITS = 6

export const generateTotpSecret = () => encodeBase32(crypto.randomBytes(20))

export const getTotpAuthUrl = ({
  issuer,
  account,
  secret
}: {
  issuer: string
  account: string
  secret: string
}) => {
  const label = `${issuer}:${account}`
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(DIGITS),
    period: String(STEP_SECONDS)
  })

  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`
}

export const verifyTotp = (secret: string, code: string) => {
  const normalizedCode = code.replace(/\s/g, '')

  if (!/^\d{6}$/.test(normalizedCode)) {
    return false
  }

  const counter = Math.floor(Date.now() / 1000 / STEP_SECONDS)

  for (const offset of [-1, 0, 1]) {
    const expectedCode = generateTotp(secret, counter + offset)

    if (timingSafeEqual(expectedCode, normalizedCode)) {
      return true
    }
  }

  return false
}

const generateTotp = (secret: string, counter: number) => {
  const key = decodeBase32(secret)
  const buffer = Buffer.alloc(8)
  buffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0)
  buffer.writeUInt32BE(counter, 4)

  const hmac = crypto.createHmac('sha1', key).update(buffer).digest()
  const offset = (hmac.at(-1) ?? 0) & 0x0f
  const binary =
    ((hmac.at(offset) ?? 0) & 0x7f) << 24 |
    ((hmac.at(offset + 1) ?? 0) & 0xff) << 16 |
    ((hmac.at(offset + 2) ?? 0) & 0xff) << 8 |
    ((hmac.at(offset + 3) ?? 0) & 0xff)

  return (binary % 10 ** DIGITS).toString().padStart(DIGITS, '0')
}

const encodeBase32 = (buffer: Buffer) => {
  let bits = ''
  let output = ''

  for (const byte of buffer) {
    bits += byte.toString(2).padStart(8, '0')
  }

  for (let index = 0; index < bits.length; index += 5) {
    const chunk = bits.slice(index, index + 5).padEnd(5, '0')
    output += BASE32_ALPHABET[Number.parseInt(chunk, 2)]
  }

  return output
}

const decodeBase32 = (secret: string) => {
  const normalizedSecret = secret.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = ''

  for (const character of normalizedSecret) {
    const value = BASE32_ALPHABET.indexOf(character)

    if (value === -1) {
      throw new Error('Invalid TOTP secret')
    }

    bits += value.toString(2).padStart(5, '0')
  }

  const bytes: number[] = []

  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2))
  }

  return Buffer.from(bytes)
}

const timingSafeEqual = (left: string, right: string) => {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)

  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer)
}
