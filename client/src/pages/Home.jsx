import { Link } from 'react-router-dom'

function Home() {
  return (
    <>
      <div className="page-top">
        <h1>Финансовый план</h1>
      </div>
      <div className="card">
        <p>
          Система для построения персонального финансового плана: учёт доходов
          и расходов, бюджеты по категориям и цели накоплений.
        </p>
        <p>
          В приложении можно открыть список транзакций, посмотреть подробности
          каждой из них и сводку доходов и расходов в личном кабинете. Эти
          страницы доступны после входа.
        </p>
        <div className="actions">
          <Link className="btn" to="/catalog">
            Транзакции
          </Link>
          <Link className="btn btn-outline" to="/about">
            О проекте
          </Link>
        </div>
      </div>
    </>
  )
}

export default Home
