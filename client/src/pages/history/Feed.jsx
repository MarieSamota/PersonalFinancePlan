import { Dot } from "../../ui/Dot";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import { categoryColor } from "../../ui/colors";
import { formatDayShort, signedAmount, today } from "../../format";

function groupByDay(records) {
  const groups = [];
  for (const record of records) {
    const last = groups.at(-1);
    if (last && last.date === record.date) last.records.push(record);
    else groups.push({ date: record.date, records: [record] });
  }
  return groups;
}

export function Feed({ records, teams, teamsReady, onEdit, onDelete }) {
  const now = today();
  const lost = (r) => teamsReady && r.teamId && !teams.some((t) => t.id === r.teamId);
  const teamTitle = (id) => teams.find((t) => t.id === id)?.title ?? "Команда";

  return groupByDay(records).map((group) => {
    const total = group.records.reduce((sum, r) => sum + signedAmount(r), 0);
    const day = formatDayShort(group.date);
    return (
      <section key={group.date} className="hist-day">
        <div className="hist-day-head">
          <h3 className="section-label">{group.date === now ? `Сегодня, ${day}` : day}</h3>
          <span className="hist-day-total">
            <Money value={total} sign />
          </span>
        </div>
        <ul className="hist-rows">
          {group.records.map((r) => {
            const title = r.description || r.category;
            return (
              <li key={r.id} className="hist-row">
                <Dot color={categoryColor(r.category)} />
                <div className="hist-row-text">
                  <span className="hist-row-title">{title}</span>
                  {(r.description || r.isRecurring || r.teamId) && (
                    <span className="hist-row-meta">
                      {r.description && <span>{r.category}</span>}
                      {r.isRecurring && <span className="tag hist-tag">каждый месяц</span>}
                      {r.teamId && (
                        <span className="hist-team">
                          <Icon name="people" size={13} stroke={2.6} />
                          {teamTitle(r.teamId)}
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <span className={`hist-sum ${r.type}`}>
                  <Money value={signedAmount(r)} sign />
                </span>
                <div className="hist-row-actions">
                  <button
                    type="button"
                    className="hist-act"
                    aria-label={`Изменить: ${title}`}
                    onClick={() => onEdit(r)}
                  >
                    <Icon name="pen" size={18} />
                  </button>
                  {!lost(r) && (
                    <button
                      type="button"
                      className="hist-act"
                      aria-label={`Удалить: ${title}`}
                      onClick={() => onDelete(r)}
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}
