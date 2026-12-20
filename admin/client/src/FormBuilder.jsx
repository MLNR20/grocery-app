import { useId, useRef, useState } from 'react'
import { errorMessage } from './api.js'
import { startValues, toPayload, validate } from './formValidation.js'

/**
 * A validated form built from a list of fields, with each error shown under
 * its field.
 *
 * fields: [{ name, label, type, required, min, max, minLength, maxLength,
 *   matches, options, defaultValue, autoComplete, className }]
 *   type is 'text' (default), 'email', 'password', 'number', 'select' or
 *   'checkbox'; options is [{ value, label }] for a select.
 *
 * onSubmit(values) runs once every field is valid. Throw the request's error,
 * or return a message, to keep what was typed and show what went wrong. A
 * server error that names a `field` is shown under that field.
 *
 * To load other values, such as another row to edit, change the form's `key`.
 */
function FormBuilder({
  fields,
  initialValues,
  onSubmit,
  submitLabel,
  busyLabel = submitLabel,
  onCancel,
  cancelLabel = 'Cancel',
  onSignOut,
  disabled = false,
  error = '',
  layout = 'row',
  children,
}) {
  const [values, setValues] = useState(() => startValues(fields, initialValues))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const formRef = useRef(null)
  const id = useId()
  const row = layout === 'row'

  function change(name, value) {
    const next = { ...values, [name]: value }
    setValues(next)
    // Only fields already marked wrong are checked again while typing.
    setErrors((current) =>
      validate(
        fields.filter((field) => current[field.name]),
        next,
      ),
    )
  }

  async function submit(event) {
    event.preventDefault()
    const found = validate(fields, values)
    setErrors(found)
    setFormError('')
    const first = fields.find((field) => found[field.name])
    if (first) {
      formRef.current.elements.namedItem(first.name).focus()
      return
    }

    setSending(true)
    try {
      const refused = await onSubmit(toPayload(fields, values))
      if (typeof refused === 'string') setFormError(refused)
      else setValues(startValues(fields, initialValues))
    } catch (err) {
      const named = err.response?.data?.field
      if (err.response?.status === 401 && onSignOut) onSignOut()
      else if (fields.some((field) => field.name === named)) {
        setErrors({ [named]: errorMessage(err) })
      } else setFormError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  function renderField(field) {
    const { name, label, type = 'text' } = field
    const inputId = `${id}-${name}`
    const message = errors[name]
    const shared = {
      id: inputId,
      name,
      'aria-invalid': message ? true : undefined,
      'aria-describedby': message ? `${inputId}-error` : undefined,
    }
    const note = message && (
      <p id={`${inputId}-error`} role="alert" className="text-sm text-red-700">
        {message}
      </p>
    )

    if (type === 'checkbox') {
      return (
        <div key={name} className={row ? 'mt-6 py-2' : ''}>
          <label className="flex items-center gap-2 text-sm">
            <input
              {...shared}
              type="checkbox"
              className="size-4 accent-green-600"
              checked={values[name]}
              onChange={(e) => change(name, e.target.checked)}
            />
            {label}
          </label>
          {note}
        </div>
      )
    }

    const control = {
      ...shared,
      className: 'input',
      value: values[name],
      autoComplete: field.autoComplete,
      onChange: (e) => change(name, e.target.value),
    }
    return (
      <div
        key={name}
        className={`field ${row ? (field.className ?? 'flex-1 basis-40') : ''}`}
      >
        <label htmlFor={inputId}>{label}</label>
        {type === 'select' ? (
          <select {...control}>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...control}
            type={type}
            inputMode={type === 'number' ? 'numeric' : undefined}
          />
        )}
        {note}
      </div>
    )
  }

  const shownError = formError || error
  const banner = shownError && (
    <p
      role="alert"
      className="basis-full rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {shownError}
    </p>
  )

  return (
    // noValidate: the messages under the fields replace the browser's bubbles.
    <form
      ref={formRef}
      className={row ? 'flex flex-wrap items-start gap-3' : 'flex flex-col gap-4'}
      onSubmit={submit}
      noValidate
    >
      {children}
      {fields.map(renderField)}
      {!row && banner}
      <div className={row ? 'mt-6 flex gap-3' : 'mt-1 flex flex-col gap-4'}>
        <button className="btn btn-primary" disabled={sending || disabled}>
          {sending ? busyLabel : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={sending}
          >
            {cancelLabel}
          </button>
        )}
      </div>
      {row && banner}
    </form>
  )
}

export default FormBuilder
