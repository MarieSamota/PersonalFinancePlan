import { useLocation, useNavigate, useParams } from 'react-router-dom'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import NotFound from './NotFound.jsx'
import { formatDate, signedAmount } from '../format.js'

function TransactionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { data, error, loading, reload } = useApi(`/transactions/${id}`)

  function goBack() {
    if (location.key === 'default') {
      navigate('/catalog')
    } else {
      navigate(-1)
    }
  }

  if (error?.status === 400 || error?.status === 404) {
    return <NotFound title="Транзакция не найдена" />
  }

  const rows = data && [
    ['Сумма', signedAmount(data)],
    ['Тип', data.type === 'income' ? 'Доход' : 'Расход'],
    ['Дата', formatDate(data.date)],
    ['Категория', data.category],
    ['Регулярная', data.isRecurring ? 'Да' : 'Нет'],
  ]

  return (
    <>
      <div className="page-top between">
        <h1>Транзакция № {id}</h1>
        <button className="btn-back" type="button" onClick={goBack}>
          Назад
        </button>
      </div>
      {loading || error ? (
        <RequestState loading={loading} error={error} onRetry={reload} />
      ) : (
        <div className="card">
          <h2 className="card-title">{data.description || data.category}</h2>
          <div className="info-rows">
            {rows.map(([key, value]) => (
              <div className="info-row" key={key}>
                <span className="k">{key}</span>
                <span className={key === 'Сумма' ? data.type : ''}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

export default TransactionPage
