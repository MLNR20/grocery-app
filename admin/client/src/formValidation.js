// The rules behind FormBuilder. They mirror the server's, which has the last word.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The value each field starts with, taken from `initial` where it has one. */
export function startValues(fields, initial) {
  return Object.fromEntries(
    fields.map((field) => {
      const blank = field.type === 'checkbox' ? false : ''
      return [field.name, initial?.[field.name] ?? field.defaultValue ?? blank]
    }),
  )
}

/** What is wrong with one field's value, or '' when nothing is. */
export function fieldError(field, value, values) {
  const { label, type, required, min, max, minLength, maxLength, matches } = field
  if (type === 'checkbox') return required && !value ? `${label} is required` : ''

  // Spaces count in a password, and are trimmed everywhere else.
  const text = type === 'password' ? String(value) : String(value).trim()
  if (!text) return required ? `${label} is required` : ''

  if (type === 'number') {
    const number = Number(text)
    if (!Number.isInteger(number)) return `${label} must be a whole number`
    if (number < min || number > max) {
      return `${label} must be from ${min} to ${max}`
    }
  }
  if (type === 'email' && !EMAIL.test(text)) return 'Enter a valid email'
  if (text.length < minLength) {
    return `${label} must be at least ${minLength} characters`
  }
  if (text.length > maxLength) {
    return `${label} must be ${maxLength} characters or fewer`
  }
  if (matches && value !== values[matches]) return 'Passwords do not match'
  return ''
}

/** { fieldName: message } for every field that is wrong. */
export function validate(fields, values) {
  return Object.fromEntries(
    fields
      .map((field) => [field.name, fieldError(field, values[field.name], values)])
      .filter(([, message]) => message),
  )
}

/** The values as they are sent: number fields become numbers. */
export function toPayload(fields, values) {
  return Object.fromEntries(
    fields.map(({ name, type }) => [
      name,
      type === 'number' ? Number(values[name]) : values[name],
    ]),
  )
}
