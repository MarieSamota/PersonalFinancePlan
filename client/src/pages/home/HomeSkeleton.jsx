export function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Загрузка главной страницы">
      <div className="home-row">
        <section className="tile home-balance skel-card">
          <div className="home-balance-top">
            <div className="home-balance-main">
              <div className="skel-line skel-on-tile" style={{ width: 140, height: 18 }} />
              <div className="skel-line skel-on-tile" style={{ width: 220, height: 64, marginTop: 14, borderRadius: 20 }} />
              <div className="skel-line skel-on-tile" style={{ width: 190, height: 16, marginTop: 14 }} />
              <div className="skel-pill skel-on-tile" style={{ width: 170, height: 38, marginTop: 16 }} />
            </div>
            <div className="home-balance-jar">
              <div className="skel-line skel-on-tile" style={{ width: 108, height: 158, borderRadius: 28 }} />
              <div className="skel-line skel-on-tile" style={{ width: 104, height: 14 }} />
            </div>
          </div>
          <div className="home-balance-parts">
            <div className="glass">
              <div className="skel-line skel-on-tile" style={{ width: 70, height: 14 }} />
              <div className="skel-line skel-on-tile" style={{ width: 110, height: 24, marginTop: 6 }} />
            </div>
            <div className="glass">
              <div className="skel-line skel-on-tile" style={{ width: 76, height: 14 }} />
              <div className="skel-line skel-on-tile" style={{ width: 110, height: 24, marginTop: 6 }} />
            </div>
          </div>
        </section>

        <div className="home-side">
          <div className="home-row">
            <section className="card home-budgets skel-card">
              <div className="card-head home-head">
                <div className="skel-line" style={{ width: 110, height: 24 }} />
                <div className="skel-pill" style={{ width: 112, height: 38 }} />
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skel-budget-row">
                  <div className="skel-budget-top">
                    <div className="skel-line" style={{ width: 100 + i * 18, height: 15 }} />
                    <div className="skel-line" style={{ width: 84, height: 15 }} />
                  </div>
                  <div className="skel-line" style={{ width: "100%", height: 10, borderRadius: 999 }} />
                </div>
              ))}
            </section>

            <section className="card home-upcoming skel-card">
              <div className="card-head home-head">
                <div className="skel-line" style={{ width: 145, height: 24 }} />
                <div className="skel-pill" style={{ width: 96, height: 38 }} />
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skel-budget-top" style={{ padding: "8px 0" }}>
                  <div className="skel-line" style={{ width: 130 - i * 12, height: 16 }} />
                  <div className="skel-line" style={{ width: 64, height: 16 }} />
                </div>
              ))}
            </section>
          </div>

          <div className="home-row">
            <section className="card home-days skel-card">
              <div className="card-head home-head">
                <div className="skel-line" style={{ width: 170, height: 24 }} />
                <div className="skel-pill" style={{ width: 96, height: 38 }} />
              </div>
              <div className="skel-line" style={{ width: 150, height: 15, marginBottom: 18 }} />
              <div className="skel-bars">
                {[38, 64, 28, 86, 52, 96, 44, 72, 34, 60].map((h, i) => (
                  <div key={i} className="skel-line" style={{ flex: 1, height: `${h}%`, borderRadius: 999 }} />
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
