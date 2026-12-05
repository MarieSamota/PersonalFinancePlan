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

export function formatMonth(value) {
  const [year, month] = value.split('-')
  return `${month}.${year}`
}

const CATEGORY_TILES = {
  Поступления: 'sage',
  Продукты: 'moss',
  Транспорт: 'sand',
  Кафе: 'fog',
}

export function categoryTile(category) {
  return CATEGORY_TILES[category] ?? 'stone'
}

export function categoryMark(category) {
  return (category ?? '').slice(0, 2)
}
