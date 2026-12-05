import { useState } from 'react'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import AddForm from '../components/AddForm.jsx'
import { getJson, sendJson } from '../api.js'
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

const GONE = 'Запись уже удалена другим пользователем, список обновлён'
const CHANGED = 'Пока вы смотрели список, запись изменил другой пользователь. Список обновлён – проверьте и удалите ещё раз'

function VersionTag({ marked, id }) {
  return marked.has(id) ? <span className="tag version">Есть другая версия</span> : null
}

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

function GoalList({ goals, user, error, onDelete, marked }) {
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
                <VersionTag marked={marked} id={goal.id} />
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

function BudgetList({ budgets, user, error, onDelete, marked }) {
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
              <VersionTag marked={marked} id={budget.id} />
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

function Section({ title, noun, titleOf, path, fields, list, user, renderList }) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(null)
  const versions = useApi(`${path}/versions`)
  const marked = new Set((versions.data ?? []).map((v) => v.recordId))

  function reloadAll() {
    list.reload()
    versions.reload()
  }

  async function askRemove(record) {
    setError('')
    let status
    try {
      status = await getJson(`${path}/${record.id}/editors`)
    } catch (err) {
      setError(err.status === 404 ? GONE : err.message)
      reloadAll()
      return
    }
    if (status.version !== record.version) {
      setError(CHANGED)
      reloadAll()
      return
    }
    setConfirming({ record, editors: status.editors })
  }

  async function remove() {
    const { record } = confirming
    setConfirming(null)
    try {
      await sendJson('DELETE', `${path}/${record.id}?version=${record.version}`)
    } catch (err) {
      setError(err.status === 404 ? GONE : err.status === 409 ? CHANGED : err.message)
    }
    reloadAll()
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
        renderList(list.data, error, askRemove, marked)
      )}
      {confirming && (
        <div className="modal-backdrop">
          <div className="card modal" role="dialog" aria-modal="true">
            <h2 className="card-title">
              Удалить {noun} «{titleOf(confirming.record)}»?
            </h2>
            {confirming.editors.length > 0 && (
              <p className="muted">
                Сейчас эту запись {confirming.editors.length > 1 ? 'изменяют' : 'изменяет'}{' '}
                {confirming.editors.map((id) => userName(String(id))).join(', ')}. Несохранённые
                изменения не попадут в эту запись.
              </p>
            )}
            <div className="actions">
              <button className="btn btn-danger" type="button" onClick={remove}>
                Удалить
              </button>
              <button className="btn btn-outline" type="button" onClick={() => setConfirming(null)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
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
        noun="цель"
        titleOf={(goal) => goal.title}
        path="/goals"
        fields={GOAL_FIELDS}
        list={goals}
        user={user}
        renderList={(data, error, onDelete, marked) => (
          <GoalList goals={data} user={user} error={error} onDelete={onDelete} marked={marked} />
        )}
      />

      <Section
        title="Бюджеты"
        noun="бюджет"
        titleOf={(budget) => budget.category}
        path="/budgets"
        fields={BUDGET_FIELDS}
        list={budgets}
        user={user}
        renderList={(data, error, onDelete, marked) => (
          <BudgetList
            budgets={data}
            user={user}
            error={error}
            onDelete={onDelete}
            marked={marked}
          />
        )}
      />
    </>
  )
}

export default Dashboard
