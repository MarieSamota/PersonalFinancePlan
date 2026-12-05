import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import { userName } from '../auth.js'
import { formatAmount } from '../format.js'

function totalCents(transactions, type) {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + Math.round(t.amount * 100), 0)
}

function Summary({ transactions }) {
  const income = totalCents(transactions, 'income')
  const expense = totalCents(transactions, 'expense')
  const rows = [
    ['Доходы', formatAmount(income / 100), 'income'],
    ['Расходы', formatAmount(expense / 100), 'expense'],
    ['Остаток', formatAmount((income - expense) / 100), 'amount'],
  ]

  return (
    <div className="info-rows">
      {rows.map(([key, value, className]) => (
        <div className="info-row" key={key}>
          <span className="k">{key}</span>
          <span className={className}>{value}</span>
        </div>
      ))}
    </div>
  )
}

function Dashboard({ user }) {
  const { data, error, loading, reload } = useApi('/transactions')

  return (
    <>
      <div className="page-top">
        <h1>Личный кабинет</h1>
      </div>
      {loading || error ? (
        <RequestState loading={loading} error={error} onRetry={reload} />
      ) : (
        <div className="card">
          <h2 className="card-title">{userName(user)}</h2>
          <p className="muted">Сводка по всем транзакциям плана</p>
          <Summary transactions={data} />
        </div>
      )}
    </>
  )
}

export default Dashboard
