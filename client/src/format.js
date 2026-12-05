export function formatAmount(value) {
  return Number(value).toFixed(2)
}

export function signedAmount(transaction) {
  const sign = transaction.type === 'income' ? '+' : '-'
  return `${sign}${formatAmount(transaction.amount)}`
}

export function formatDate(value) {
  if (!value) {
    return '–'
  }
  const [year, month, day] = value.split('-')
  return `${day}.${month}.${year}`
}
