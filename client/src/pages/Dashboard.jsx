import { useState } from 'react'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import AddForm from '../components/AddForm.jsx'
import { getJson, sendJson } from '../api.js'
import { userName } from '../auth.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useLanguage } from '../contexts/LanguageContext.jsx'
import {
  usePlanDispatch,
  usePlanState,
} from '../contexts/PlanContext.jsx'
import {
  clearPlan,
  decrementPlanItem,
  incrementPlanItem,
  removePlanItem,
} from '../contexts/planReducer.js'
import { formatAmount, formatDate, formatMonth } from '../format.js'

function totalCents(transactions, type) {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + Math.round(t.amount * 100), 0)
}

function planCents(items, type) {
  return items
    .filter((item) => item.type === type)
    .reduce((sum, item) => sum + Math.round(item.amount * 100) * item.count, 0)
}

function ownerLabel(ownerId, user, language, [shared, personal]) {
  if (ownerId === null) {
    return shared
  }
  const owner = String(ownerId)
  return owner === user ? personal : `${personal}, ${userName(owner, language)}`
}

const GONE = 'Запись уже удалена другим пользователем, список обновлён'
const CHANGED = 'Пока вы смотрели список, запись изменил другой пользователь. Список обновлён – проверьте и удалите ещё раз'

function VersionTag({ marked, id, label }) {
  return marked.has(id) ? <span className="tag version">{label}</span> : null
}

function canEdit(record, user) {
  return record.ownerId === null ? user === '1' : String(record.ownerId) === user
}

function percent(saved, target) {
  return Number(target) > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0
}

function Summary({ transactions, t }) {
  const income = totalCents(transactions, 'income')
  const expense = totalCents(transactions, 'expense')
  const tiles = [
    [t.incomeTile, formatAmount(income / 100), 'sage'],
    [t.expenseTile, formatAmount(expense / 100), 'sand'],
    [t.balanceTile, formatAmount((income - expense) / 100), 'fog'],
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

function PlanFavoritesSection({ t }) {
  const { items } = usePlanState()
  const dispatch = usePlanDispatch()

  const income = planCents(items, 'income')
  const expense = planCents(items, 'expense')

  return (
    <>
      <div className="section-top">
        <h2 className="section-title">{t.planTitle}</h2>
        {items.length > 0 && (
          <button
            className="btn btn-outline"
            type="button"
            onClick={() => dispatch(clearPlan())}
          >
            {t.planClear}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="card muted">{t.planEmpty}</p>
      ) : (
        <div className="card">
          <div className="info-rows">
            {items.map((item) => {
              const subtotal = (Math.round(item.amount * 100) * item.count) / 100
              const sign = item.type === 'income' ? '+' : '-'
              return (
                <div className="info-row plan-row" key={item.id}>
                  <span className="plan-main">
                    <b>{item.title}</b>
                    <span className="tag">{item.category}</span>
                  </span>
                  <span className="plan-controls">
                    <button
                      className="qty-btn"
                      type="button"
                      aria-label="-"
                      onClick={() => dispatch(decrementPlanItem(item.id))}
                    >
                      −
                    </button>
                    <span className="qty-value">×{item.count}</span>
                    <button
                      className="qty-btn"
                      type="button"
                      aria-label="+"
                      onClick={() => dispatch(incrementPlanItem(item.id))}
                    >
                      +
                    </button>
                    <span className={item.type}>
                      {sign}
                      {formatAmount(subtotal)}
                    </span>
                    <button
                      className="btn-delete"
                      type="button"
                      onClick={() => dispatch(removePlanItem(item.id))}
                    >
                      {t.remove}
                    </button>
                  </span>
                </div>
              )
            })}
          </div>
          <div className="tiles">
            <div className="tile sage">
              <div className="tile-label">{t.planIncome}</div>
              <div className="tile-value">{formatAmount(income / 100)}</div>
            </div>
            <div className="tile sand">
              <div className="tile-label">{t.planExpense}</div>
              <div className="tile-value">{formatAmount(expense / 100)}</div>
            </div>
            <div className="tile fog">
              <div className="tile-label">{t.planTotal}</div>
              <div className="tile-value">{formatAmount((income - expense) / 100)}</div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function GoalList({ goals, user, language, t, error, onDelete, marked }) {
  if (goals.length === 0) {
    return <p className="card muted">{t.goalsEmpty}</p>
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
                <span className="tag">
                  {ownerLabel(goal.ownerId, user, language, [t.sharedGoal, t.personalGoal])}
                </span>
                <VersionTag marked={marked} id={goal.id} label={t.otherVersion} />
              </span>
              <span className="goal-sum">
                {formatAmount(goal.savedAmount)} {t.of} {formatAmount(goal.targetAmount)}
              </span>
            </div>
            <div className="bar">
              <span style={{ width: `${value}%` }} />
            </div>
            <div className="goal-note">
              <span>
                {value}%, {goal.deadline ? `${t.until} ${formatDate(goal.deadline)}` : t.noDeadline}
              </span>
              {canEdit(goal, user) && (
                <button className="btn-delete" type="button" onClick={() => onDelete(goal)}>
                  {t.remove}
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BudgetList({ budgets, user, language, t, error, onDelete, marked }) {
  if (budgets.length === 0) {
    return <p className="card muted">{t.budgetsEmpty}</p>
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
              <span className="tag">
                {ownerLabel(budget.ownerId, user, language, [t.sharedBudget, t.personalBudget])}
              </span>
              <VersionTag marked={marked} id={budget.id} label={t.otherVersion} />
            </span>
            <span className="budget-value">
              <span className="muted">{formatMonth(budget.month)}</span>
              <b>{formatAmount(budget.limitAmount)}</b>
              {withActions &&
                (canEdit(budget, user) ? (
                  <button className="btn-delete" type="button" onClick={() => onDelete(budget)}>
                    {t.remove}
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

function Section({ title, noun, titleOf, path, fields, list, user, language, t, renderList }) {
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
            {t.addBtn}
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
              {t.deleteConfirmTitle} {noun} «{titleOf(confirming.record)}»?
            </h2>
            {confirming.editors.length > 0 && (
              <p className="muted">
                Сейчас эту запись {confirming.editors.length > 1 ? 'изменяют' : 'изменяет'}{' '}
                {confirming.editors.map((id) => userName(String(id), language)).join(', ')}. Несохранённые
                изменения не попадут в эту запись.
              </p>
            )}
            <div className="actions">
              <button className="btn btn-danger" type="button" onClick={remove}>
                {t.remove}
              </button>
              <button className="btn btn-outline" type="button" onClick={() => setConfirming(null)}>
                {t.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Dashboard() {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const transactions = useApi('/transactions')
  const goals = useApi('/goals')
  const budgets = useApi('/budgets?sort=month')

  const goalFields = [
    { name: 'title', label: t.goalFields.title, type: 'text' },
    { name: 'targetAmount', label: t.goalFields.targetAmount, type: 'amount' },
    { name: 'savedAmount', label: t.goalFields.savedAmount, type: 'amount' },
    { name: 'deadline', label: t.goalFields.deadline, type: 'date' },
  ]

  const budgetFields = [
    { name: 'category', label: t.budgetFields.category, type: 'text' },
    { name: 'limitAmount', label: t.budgetFields.limitAmount, type: 'amount' },
    { name: 'month', label: t.budgetFields.month, type: 'month' },
  ]

  return (
    <>
      <div className="page-top">
        <h1>{t.dashboardTitle}</h1>
      </div>
      {transactions.loading || transactions.error ? (
        <RequestState
          loading={transactions.loading}
          error={transactions.error}
          onRetry={transactions.reload}
        />
      ) : (
        <div className="card">
          <h2 className="card-title">{userName(user, language)}</h2>
          <p className="muted">{t.summarySubtitle}</p>
          <Summary transactions={transactions.data} t={t} />
        </div>
      )}

      <PlanFavoritesSection t={t} />

      <Section
        title={t.goalsTitle}
        noun={t.goalNoun}
        titleOf={(goal) => goal.title}
        path="/goals"
        fields={goalFields}
        list={goals}
        user={user}
        language={language}
        t={t}
        renderList={(data, error, onDelete, marked) => (
          <GoalList
            goals={data}
            user={user}
            language={language}
            t={t}
            error={error}
            onDelete={onDelete}
            marked={marked}
          />
        )}
      />

      <Section
        title={t.budgetsTitle}
        noun={t.budgetNoun}
        titleOf={(budget) => budget.category}
        path="/budgets"
        fields={budgetFields}
        list={budgets}
        user={user}
        language={language}
        t={t}
        renderList={(data, error, onDelete, marked) => (
          <BudgetList
            budgets={data}
            user={user}
            language={language}
            t={t}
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
