import { Link, useSearchParams } from 'react-router-dom'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import { useLanguage } from '../contexts/LanguageContext.jsx'
import {
  usePlanDispatch,
  usePlanState,
} from '../contexts/PlanContext.jsx'
import { addPlanItem, removePlanItem } from '../contexts/planReducer.js'
import { categoryMark, categoryTile, formatDate, signedAmount } from '../format.js'

function TransactionList({ transactions, filtered }) {
  const { t } = useLanguage()
  const { items } = usePlanState()
  const dispatch = usePlanDispatch()

  if (transactions.length === 0) {
    return <p className="card muted">{filtered ? t.noFilteredTx : t.noTx}</p>
  }

  function toggleFavorite(event, transaction, isFavorite) {
    event.preventDefault()
    event.stopPropagation()
    if (isFavorite) {
      dispatch(removePlanItem(transaction.id))
    } else {
      dispatch(addPlanItem(transaction))
    }
  }

  return (
    <div className="list">
      {transactions.map((tx) => {
        const favorite = items.find((entry) => entry.id === tx.id)
        const isFavorite = Boolean(favorite)
        return (
          <Link key={tx.id} className="tx" to={`/catalog/${tx.id}`}>
            <span className={`tile-mark ${categoryTile(tx.category)}`}>
              {categoryMark(tx.category)}
            </span>
            <div className="tx-main">
              <div className="tx-title">{tx.description || tx.category}</div>
              <div className="tx-sub">
                <span>{formatDate(tx.date)}</span>
                {tx.description && <span>{tx.category}</span>}
              </div>
            </div>
            <button
              type="button"
              className={isFavorite ? 'chip chip-sm active' : 'chip chip-sm'}
              onClick={(event) => toggleFavorite(event, tx, isFavorite)}
            >
              {isFavorite ? `${t.inPlan} (${favorite.count})` : t.addToPlan}
            </button>
            <span className={`tx-amount ${tx.type}`}>{signedAmount(tx)}</span>
            <span className="chev" />
          </Link>
        )
      })}
    </div>
  )
}

function Catalog() {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const param = searchParams.get('type')
  const type = param === 'income' || param === 'expense' ? param : ''
  const { data, error, loading, reload } = useApi(
    `/transactions?sort=date&order=desc${type ? `&type=${type}` : ''}`,
  )

  const filters = [
    ['', t.filterAll],
    ['income', t.filterIncome],
    ['expense', t.filterExpense],
  ]

  function selectType(value) {
    setSearchParams(value ? { type: value } : {})
  }

  return (
    <>
      <div className="page-top">
        <h1>{t.catalogTitle}</h1>
      </div>
      <div className="filters">
        {filters.map(([value, label]) => (
          <button
            key={value || 'all'}
            type="button"
            className={value === type ? 'chip active' : 'chip'}
            onClick={() => selectType(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {loading || error ? (
        <RequestState loading={loading} error={error} onRetry={reload} />
      ) : (
        <TransactionList transactions={data} filtered={type !== ''} />
      )}
    </>
  )
}

export default Catalog
