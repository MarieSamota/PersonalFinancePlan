import { Link } from "react-router-dom";
import { Money } from "../../ui/Money";
import { CoinJar } from "./CoinJar";

const clamp = (value) => Math.max(0, Math.min(1, value));

export function BalanceTile({ income, expense, totals }) {
  const balance = income - expense;
  const limits = totals.limit > 0;
  const share = limits
    ? clamp(totals.remaining / totals.limit)
    : clamp(income > 0 ? balance / income : 0);
  const percent = Math.round(share * 100);
  return (
    <section className="tile home-balance">
      <div className="home-balance-top">
        <div className="home-balance-main">
          <h2 className="home-balance-label">Остаток на счёте</h2>
          <p className="hero-number home-balance-number">
            <Money value={balance} />
          </p>
          <p className="home-balance-note">доходы минус расходы за месяц</p>
          <Link className="card-link home-link" to="/analytics">
            Подробнее в аналитике
          </Link>
        </div>
        <div className="home-balance-jar">
          <CoinJar level={share} height={144} />
          {limits ? (
            <p>
              {percent}% бюджета
              <br />
              свободно
            </p>
          ) : (
            <p>
              осталось
              <br />
              от доходов {percent}%
            </p>
          )}
        </div>
      </div>
      <div className="home-balance-parts">
        <div className="glass">
          <span>Доходы</span>
          <Money value={income} sign />
        </div>
        <div className="glass">
          <span>Расходы</span>
          <Money value={-expense} />
        </div>
        {limits && (
          <div className="glass home-balance-limits">
            <span>Осталось по бюджетам</span>
            <Money value={totals.remaining} />
          </div>
        )}
      </div>
    </section>
  );
}
