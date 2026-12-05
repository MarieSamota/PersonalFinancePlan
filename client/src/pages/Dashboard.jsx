import { useState } from 'react'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import AddForm from '../components/AddForm.jsx'
import { sendJson } from '../api.js'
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

const GOAL_FIELDS = [
  { name: 'title', label: 'Название', type: 'text' },
  { name: 'targetAmount', label: 'Сколько накопить', type: 'amount' },
  { name: 'savedAmount', label: 'Уже накоплено', type: 'amount' },
  { name: 'deadline', label: 'Срок', type: 'date' },
]

const BUDGET_FIELDS = [
  { name: 'category', label: 'Категория', type: 'text' },
  { name: 'limitAmount', label: 'Лимит на месяц', type: 'amount' },
  { name: 'month', label: 'Месяц', type: 'month' },
]

function canEdit(record, user) {
  return record.ownerId === null ? user === '1' : String(record.ownerId) === user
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

function GoalList({ goals, user, error, onDelete }) {
  if (goals.length === 0) {
    return <p className="card muted">Целей пока нет.</p>
  }

  return (
    <div className="card">
      {error && <p className="errors">{error}</p>}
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
              <span>
                {value}%, {goal.deadline ? `до ${formatDate(goal.deadline)}` : 'без срока'}
              </span>
              {canEdit(goal, user) && (
                <button className="btn-delete" type="button" onClick={() => onDelete(goal)}>
                  Удалить
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BudgetList({ budgets, user, error, onDelete }) {
  if (budgets.length === 0) {
    return <p className="card muted">Бюджетов пока нет.</p>
  }
  const withActions = budgets.some((budget) => canEdit(budget, user))

  return (
    <div className="card">
      {error && <p className="errors">{error}</p>}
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
              {withActions &&
                (canEdit(budget, user) ? (
                  <button className="btn-delete" type="button" onClick={() => onDelete(budget)}>
                    Удалить
                  </button>
                ) : (
                  <span className="btn-delete" />
                ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Section({ title, path, fields, list, user, renderList }) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  async function remove(record) {
    setError('')
    try {
      await sendJson('DELETE', `${path}/${record.id}`)
    } catch (err) {
      setError(err.message)
    }
    list.reload()
  }

  function added() {
    setAdding(false)
    setError('')
    list.reload()
  }

  return (
    <>
      <div className="section-top">
        <h2 className="section-title">{title}</h2>
        {!adding && (
          <button className="btn btn-outline" type="button" onClick={() => setAdding(true)}>
            Добавить
          </button>
        )}
      </div>
      {adding && (
        <AddForm
          path={path}
          fields={fields}
          isMain={user === '1'}
          onAdded={added}
          onCancel={() => setAdding(false)}
        />
      )}
      {list.loading || list.error ? (
        <RequestState loading={list.loading} error={list.error} onRetry={list.reload} />
      ) : (
        renderList(list.data, error, remove)
      )}
    </>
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

      <Section
        title="Цели"
        path="/goals"
        fields={GOAL_FIELDS}
        list={goals}
        user={user}
        renderList={(data, error, onDelete) => (
          <GoalList goals={data} user={user} error={error} onDelete={onDelete} />
        )}
      />

      <Section
        title="Бюджеты"
        path="/budgets"
        fields={BUDGET_FIELDS}
        list={budgets}
        user={user}
        renderList={(data, error, onDelete) => (
          <BudgetList budgets={data} user={user} error={error} onDelete={onDelete} />
        )}
      />
    </>
  )
}

export default Dashboard
