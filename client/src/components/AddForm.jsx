import { useState } from 'react'
import { sendJson } from '../api.js'

function cleanAmount(text) {
  let value = text.replace(',', '.').replace(/[^\d.]/g, '')
  const dot = value.indexOf('.')
  if (dot !== -1) {
    value = value.slice(0, dot + 1) + value.slice(dot + 1).replace(/\./g, '')
  }
  const [whole, fraction] = value.split('.')
  return fraction === undefined ? whole.slice(0, 13) : `${whole.slice(0, 13)}.${fraction.slice(0, 2)}`
}

function amountValue(text) {
  return /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : text
}

function errorTexts(error, fields) {
  if (error.details.length === 0) {
    return [error.message]
  }
  return error.details.map((detail) => {
    const field = fields.find((f) => f.name === detail.field)
    return field
      ? detail.message.replace(`Поле ${field.name}`, `Поле «${field.label}»`)
      : detail.message.replace(/ \(\w+\)/g, '')
  })
}

function AddForm({ path, fields, isMain, onAdded, onCancel }) {
  const [values, setValues] = useState({})
  const [personal, setPersonal] = useState('false')
  const [errors, setErrors] = useState([])
  const [sending, setSending] = useState(false)

  function change(field, text) {
    setValues({ ...values, [field.name]: field.type === 'amount' ? cleanAmount(text) : text })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const body = { personal: isMain ? personal === 'true' : true }
    fields.forEach((field) => {
      const value = (values[field.name] ?? '').trim()
      if (value !== '') {
        body[field.name] = field.type === 'amount' ? amountValue(value) : value
      }
    })

    setSending(true)
    try {
      await sendJson('POST', path, body)
    } catch (error) {
      setErrors(errorTexts(error, fields))
      setSending(false)
      return
    }
    onAdded()
  }

  return (
    <form className="card section-form" onSubmit={handleSubmit} noValidate>
      {errors.length > 0 && (
        <div className="errors">
          {errors.map((text) => (
            <div key={text}>{text}</div>
          ))}
        </div>
      )}
      {fields.map((field) => (
        <div className="field" key={field.name}>
          <label htmlFor={field.name}>{field.label}</label>
          <input
            id={field.name}
            type={field.type === 'amount' ? 'text' : field.type}
            inputMode={field.type === 'amount' ? 'decimal' : undefined}
            maxLength={field.type === 'amount' ? 16 : 50}
            autoComplete="off"
            value={values[field.name] ?? ''}
            onChange={(event) => change(field, event.target.value)}
          />
        </div>
      ))}
      {isMain ? (
        <div className="field">
          <label htmlFor="personal">Доступ</label>
          <select id="personal" value={personal} onChange={(event) => setPersonal(event.target.value)}>
            <option value="false">Общий</option>
            <option value="true">Личный</option>
          </select>
        </div>
      ) : (
        <p className="hint">Запись будет личной: её видят только владелец и главный пользователь</p>
      )}
      <div className="actions">
        <button className="btn" type="submit" disabled={sending}>
          Добавить
        </button>
        <button className="btn btn-outline" type="button" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  )
}

export default AddForm
