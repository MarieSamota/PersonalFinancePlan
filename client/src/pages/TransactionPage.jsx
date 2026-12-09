import { useLocation, useNavigate, useParams } from 'react-router-dom'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import NotFound from './NotFound.jsx'
import { useLanguage } from '../contexts/LanguageContext.jsx'
import {
  usePlanDispatch,
  usePlanState,
} from '../contexts/PlanContext.jsx'
import { addPlanItem, removePlanItem } from '../contexts/planReducer.js'
import { formatDate, signedAmount } from '../format.js'

function TransactionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useLanguage()
  const { items } = usePlanState()
  const dispatch = usePlanDispatch()
  const { data, error, loading, reload } = useApi(`/transactions/${id}`)

  function goBack() {
    if (location.key === 'default') {
      navigate('/catalog')
    } else {
      navigate(-1)
    }
  }

  if (error?.status === 400 || error?.status === 404) {
    return <NotFound title={t.txNotFound} />
  }

  const rows = data && [
    [t.amount, signedAmount(data)],
    [t.type, data.type === 'income' ? t.incomeType : t.expenseType],
    [t.date, formatDate(data.date)],
    [t.category, data.category],
    [t.recurring, data.isRecurring ? t.yes : t.no],
  ]

  const favorite = data && items.find((entry) => entry.id === data.id)

  return (
    <>
      <div className="page-top between">
        <h1>
          {t.txHeading} {id}
        </h1>
        <button className="btn-back" type="button" onClick={goBack}>
          {t.back}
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
                <span className={key === t.amount ? data.type : ''}>{value}</span>
              </div>
            ))}
          </div>
          <div className="actions">
            {favorite ? (
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => dispatch(removePlanItem(data.id))}
              >
                {t.removeFromPlan} ({favorite.count})
              </button>
            ) : (
              <button
                className="btn"
                type="button"
                onClick={() => dispatch(addPlanItem(data))}
              >
                {t.addToPlan}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default TransactionPage
