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
  const tiles = [
    ['Доходы', formatAmount(income / 100), 'sage'],
    ['Расходы', formatAmount(expense / 100), 'sand'],
    ['Остаток', formatAmount((income - expense) / 100), 'fog'],
  ]

  return (
    <div className="tiles">
      {tiles.map(([label, value, color]) => (
        <div className={`tile ${color}`} key={label}>
          <div className="tile-label">{label}</div>
          <div className="tile-value">{value}</div>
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
