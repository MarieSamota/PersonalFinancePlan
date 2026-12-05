function RequestState({ loading, error, onRetry }) {
  if (loading) {
    return <p className="muted">Загрузка...</p>
  }

  return (
    <div className="card center">
      <p>{error.message}</p>
      <button className="btn" type="button" onClick={onRetry}>
        Повторить
      </button>
    </div>
  )
}

export default RequestState
