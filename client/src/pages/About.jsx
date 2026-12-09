import { useLanguage } from '../contexts/LanguageContext.jsx'

function About() {
  const { language, t } = useLanguage()
  const rows =
    language === 'en'
      ? [
          ['Client', 'React, React Router, Context API, useReducer'],
          ['Storage security', 'Web Crypto API (AES-256-GCM, per-record IV)'],
          ['Server', 'Node.js, Express, REST API'],
          ['Database', 'PostgreSQL, Sequelize'],
        ]
      : [
          ['Клиент', 'React, React Router, Context API, useReducer'],
          ['Защита хранилища', 'Web Crypto API (AES-256-GCM, случайный IV)'],
          ['Сервер', 'Node.js, Express, REST API'],
          ['База данных', 'PostgreSQL, Sequelize'],
        ]

  return (
    <>
      <div className="page-top">
        <h1>{t.aboutTitle}</h1>
      </div>
      <div className="card">
        <p>{t.aboutLead}</p>
        <p>{t.aboutDesc}</p>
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
