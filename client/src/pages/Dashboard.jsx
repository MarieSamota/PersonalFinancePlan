import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import { userName } from '../auth.js'
import { formatAmount, formatDate, formatMonth } from '../format.js'

function totalCents(transactions, type) {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + Math.round(t.amount * 100), 0)
}

function ownerLabel(ownerId, user, [shared, personal]) {
  if (ownerId === null) {
    return shared
  }
  const owner = String(ownerId)
  return owner === user ? personal : `${personal}, ${userName(owner)}`
}

function percent(saved, target) {
  return Number(target) > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0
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

function GoalList({ goals, user }) {
  if (goals.length === 0) {
    return <p className="card muted">Целей пока нет.</p>
  }

  return (
    <div className="card">
      {goals.map((goal) => {
        const value = percent(goal.savedAmount, goal.targetAmount)
        return (
          <div className="goal" key={goal.id}>
            <div className="goal-top">
              <span className="goal-title">
                {goal.title}
                <span className="tag">{ownerLabel(goal.ownerId, user, ['Общая', 'Личная'])}</span>
              </span>
              <span className="goal-sum">
                {formatAmount(goal.savedAmount)} из {formatAmount(goal.targetAmount)}
              </span>
            </div>
            <div className="bar">
              <span style={{ width: `${value}%` }} />
            </div>
            <div className="goal-note">
              {value}%, {goal.deadline ? `до ${formatDate(goal.deadline)}` : 'без срока'}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BudgetList({ budgets, user }) {
  if (budgets.length === 0) {
    return <p className="card muted">Бюджетов пока нет.</p>
  }

  return (
    <div className="card">
      <div className="info-rows">
        {budgets.map((budget) => (
          <div className="info-row" key={budget.id}>
            <span className="budget-name">
              {budget.category}
              <span className="tag">{ownerLabel(budget.ownerId, user, ['Общий', 'Личный'])}</span>
            </span>
            <span className="budget-value">
              <span className="muted">{formatMonth(budget.month)}</span>
              <b>{formatAmount(budget.limitAmount)}</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Dashboard({ user }) {
  const transactions = useApi('/transactions')
  const goals = useApi('/goals')
  const budgets = useApi('/budgets?sort=month')

  return (
    <>
      <div className="page-top">
        <h1>Личный кабинет</h1>
      </div>
      {transactions.loading || transactions.error ? (
        <RequestState
          loading={transactions.loading}
          error={transactions.error}
          onRetry={transactions.reload}
        />
      ) : (
        <div className="card">
          <h2 className="card-title">{userName(user)}</h2>
          <p className="muted">Сводка по всем транзакциям плана</p>
          <Summary transactions={transactions.data} />
        </div>
      )}

      <h2 className="section-title">Цели</h2>
      {goals.loading || goals.error ? (
        <RequestState loading={goals.loading} error={goals.error} onRetry={goals.reload} />
      ) : (
        <GoalList goals={goals.data} user={user} />
      )}

      <h2 className="section-title">Бюджеты</h2>
      {budgets.loading || budgets.error ? (
        <RequestState loading={budgets.loading} error={budgets.error} onRetry={budgets.reload} />
      ) : (
        <BudgetList budgets={budgets.data} user={user} />
      )}
    </>
  )
}

export default Dashboard
