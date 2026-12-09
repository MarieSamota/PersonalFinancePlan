import { useState } from 'react'
import { sendJson } from '../api.js'
import { useLanguage } from '../contexts/LanguageContext.jsx'

function cleanAmount(text) {
  let value = text.replace(',', '.').replace(/[^\d.]/g, '')
  const dot = value.indexOf('.')
  if (dot !== -1) {
    value = value.slice(0, dot + 1) + value.slice(dot + 1).replace(/\./g, '')
  }
  const [whole, fraction] = value.split('.')
  return fraction === undefined ? whole.slice(0, 13) : `${whole.slice(0, 13)}.${fraction.slice(0, 2)}`
}

function cleanMonth(text) {
  const digits = text.replace(/\D/g, '').slice(0, 6)
  return digits.length > 2 ? `${digits.slice(0, 2)}.${digits.slice(2)}` : digits
}

function amountValue(text) {
  return /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : text
}

function monthValue(text) {
  const match = /^(\d{2})\.(\d{4})$/.exec(text)
  return match ? `${match[2]}-${match[1]}` : text
}

const INPUTS = {
  amount: { type: 'text', inputMode: 'decimal', maxLength: 16, clean: cleanAmount, value: amountValue },
  month: { type: 'text', inputMode: 'numeric', maxLength: 7, placeholder: 'мм.гггг', clean: cleanMonth, value: monthValue },
}

function errorTexts(error, fields) {
  if (error.details.length === 0) {
    return [error.message]
  }
  return error.details.map((detail) => {
    const field = fields.find((f) => f.name === detail.field)
    if (!field) {
      return detail.message.replace(/ \(\w+\)/g, '')
    }
    const text = detail.message.replace(`Поле ${field.name}`, `Поле «${field.label}»`)
    return field.type === 'month' ? text.replace('ГГГГ-ММ', 'ММ.ГГГГ') : text
  })
}

function AddForm({ path, fields, isMain, onAdded, onCancel }) {
  const { t } = useLanguage()
  const [values, setValues] = useState({})
  const [personal, setPersonal] = useState('false')
  const [errors, setErrors] = useState([])
  const [sending, setSending] = useState(false)

  function change(field, text) {
    const input = INPUTS[field.type]
    setValues({ ...values, [field.name]: input ? input.clean(text) : text })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const body = { personal: isMain ? personal === 'true' : true }
    fields.forEach((field) => {
      const value = (values[field.name] ?? '').trim()
      if (value !== '') {
        body[field.name] = INPUTS[field.type] ? INPUTS[field.type].value(value) : value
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
            type={INPUTS[field.type]?.type ?? field.type}
            inputMode={INPUTS[field.type]?.inputMode}
            maxLength={INPUTS[field.type]?.maxLength ?? 50}
            placeholder={INPUTS[field.type]?.placeholder}
            autoComplete="off"
            value={values[field.name] ?? ''}
            onChange={(event) => change(field, event.target.value)}
          />
        </div>
      ))}
      {isMain ? (
        <div className="field">
          <label htmlFor="personal">{t.accessLabel}</label>
          <select id="personal" value={personal} onChange={(event) => setPersonal(event.target.value)}>
            <option value="false">{t.accessShared}</option>
            <option value="true">{t.accessPersonal}</option>
          </select>
        </div>
      ) : (
        <p className="hint">{t.personalHint}</p>
      )}
      <div className="actions">
        <button className="btn" type="submit" disabled={sending}>
          {t.addBtn}
        </button>
        <button className="btn btn-outline" type="button" onClick={onCancel}>
          {t.cancelBtn}
        </button>
      </div>
    </form>
  )
}

export default AddForm
