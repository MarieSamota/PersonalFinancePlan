function About() {
  const rows = [
    ['Клиент', 'React, React Router'],
    ['Сервер', 'Node.js, Express, REST API'],
    ['База данных', 'PostgreSQL, Sequelize'],
  ]

  return (
    <>
      <div className="page-top">
        <h1>О проекте</h1>
      </div>
      <div className="card">
        <p>
          Курсовой проект «Система для построения персонального финансового
          плана (бюджетирование, цели)».
        </p>
        <p>
          Клиент работает как одностраничное приложение: при переходе по меню
          страница не перезагружается, меняется только адрес и содержимое.
          Данные о транзакциях, целях и бюджетах клиент получает от REST API
          сервера.
        </p>
        <div className="info-rows">
          {rows.map(([key, value]) => (
            <div className="info-row" key={key}>
              <span className="k">{key}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

export default About
