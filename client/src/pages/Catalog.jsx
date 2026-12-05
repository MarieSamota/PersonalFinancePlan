import { Link } from 'react-router-dom'
import useApi from '../hooks/useApi.js'
import RequestState from '../components/RequestState.jsx'
import { categoryMark, categoryTile, formatDate, signedAmount } from '../format.js'

function TransactionList({ transactions }) {
  if (transactions.length === 0) {
    return <p className="card muted">Транзакций пока нет.</p>
  }

  return (
    <div className="list">
      {transactions.map((t) => (
        <Link key={t.id} className="tx" to={`/catalog/${t.id}`}>
          <span className={`tile-mark ${categoryTile(t.category)}`}>
            {categoryMark(t.category)}
          </span>
          <div className="tx-main">
            <div className="tx-title">{t.description || t.category}</div>
            <div className="tx-sub">
              <span>{formatDate(t.date)}</span>
              {t.description && <span>{t.category}</span>}
            </div>
          </div>
          <span className={`tx-amount ${t.type}`}>{signedAmount(t)}</span>
          <span className="chev" />
        </Link>
      ))}
    </div>
  )
}

function Catalog() {
  const { data, error, loading, reload } = useApi(
    '/transactions?sort=date&order=desc',
  )

  return (
    <>
      <div className="page-top">
        <h1>Транзакции</h1>
      </div>
      {loading || error ? (
        <RequestState loading={loading} error={error} onRetry={reload} />
      ) : (
        <TransactionList transactions={data} />
      )}
    </>
  )
}

export default Catalog
