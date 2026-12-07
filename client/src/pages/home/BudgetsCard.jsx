import { Link } from "react-router-dom";
import { Dot } from "../../ui/Dot";
import { Money } from "../../ui/Money";
import { Progress } from "../../ui/Progress";
import { EmptyState } from "../../ui/States";
import { accentVar, categoryColor } from "../../ui/colors";

export function BudgetsCard({ budgets }) {
  const active = budgets.filter((budget) => budget.status === "active");

  return (
    <section className="card home-budgets">
      <div className="card-head home-head">
        <h2 className="card-title">Бюджеты</h2>
        <Link className="card-link home-link" to="/budgets">
          Все лимиты
        </Link>
      </div>
      {active.length === 0 && <EmptyState title="Лимитов пока нет" />}
      {active.map((budget) => {
        const color = categoryColor(budget.category);
        const spent = Number(budget.spent);
        const limit = Number(budget.limitAmount);
        return (
          <div key={budget.id} className="home-budget" style={{ "--home-fill": accentVar(color) }}>
            <div className="home-budget-row">
              <span className="home-budget-name">
                <Dot color={color} />
                {budget.category}
              </span>
              {budget.over ? (
                <span className="home-budget-over">
                  превышен на <Money value={spent - limit} currency={false} />
                </span>
              ) : (
                <span className="home-budget-sum">
                  <Money value={spent} currency={false} /> из <Money value={limit} currency={false} />
                </span>
              )}
            </div>
            <Progress
              value={(spent / limit) * 100}
              over={budget.over}
              label={`${budget.category}: потрачено ${Math.floor((spent / limit) * 100)}% лимита`}
            />
          </div>
        );
      })}
    </section>
  );
}
