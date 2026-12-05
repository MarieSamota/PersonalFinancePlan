import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isUserId } from '../auth.js'

function Login({ onLogin }) {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const id = value.trim()
    if (id === '') {
      setError('Введите номер пользователя')
      return
    }
    if (!isUserId(id)) {
      setError('Номер пользователя – целое число от 1 до 999999999')
      return
    }
    onLogin(id)
    navigate('/dashboard')
  }

  return (
    <>
      <div className="page-top">
        <h1>Вход</h1>
      </div>
      <form className="card" onSubmit={handleSubmit} noValidate>
        {error && <p className="errors">{error}</p>}
        <div className="field">
          <label htmlFor="user">Номер пользователя</label>
          <input
            id="user"
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <p className="hint">1 – главный пользователь, другие номера – участники плана</p>
        </div>
        <button className="btn" type="submit">
          Войти
        </button>
      </form>
    </>
  )
}

export default Login
