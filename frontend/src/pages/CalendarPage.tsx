export default function CalendarPage() {
  return (
    <section className="calendar-dashboard-page" aria-label="Calendrier de trading">
      <header className="calendar-dashboard-header">
        <div className="calendar-dashboard-left">
          <button type="button" className="calendar-dashboard-brand" aria-label="Dashboard">◣</button>
          <div className="calendar-dashboard-title-group">
            <span>Dashboard</span>
          </div>
        </div>

        <div className="calendar-dashboard-actions">
          <div className="calendar-dashboard-search">STOMINA campaign</div>
          <button type="button" className="calendar-dashboard-action-icon">⤴</button>
          <button type="button" className="calendar-dashboard-action-icon">◌</button>
          <div className="calendar-dashboard-user-pill">
            <span className="calendar-dashboard-avatar">H</span>
            <div>
              <strong>Hossein</strong>
              <small>@user@...953</small>
            </div>
          </div>
        </div>
      </header>

      <div className="calendar-dashboard-grid">
        <aside className="calendar-dashboard-rail" aria-label="Navigation secondaire">
          <button type="button" className="calendar-dashboard-rail-button active">◫</button>
          <button type="button" className="calendar-dashboard-rail-button">◧</button>
          <button type="button" className="calendar-dashboard-rail-button">◍</button>
          <button type="button" className="calendar-dashboard-rail-button">◐</button>
          <button type="button" className="calendar-dashboard-rail-button">◔</button>
          <button type="button" className="calendar-dashboard-rail-button">◉</button>
        </aside>

        <main className="calendar-dashboard-main">
          <div className="calendar-cards-row">
            <section className="calendar-panel calendar-overview">
              <div className="calendar-panel-header">
                <div>
                  <h2>My Campaigns</h2>
                  <small>3 persons and @yerimaldo have access.</small>
                </div>
                <button type="button">Finance</button>
              </div>

              <div className="calendar-overview-tabs">
                <button type="button" className="active">Overview</button>
                <button type="button">Max records</button>
                <button type="button">Comparative rates</button>
              </div>

              <div className="calendar-mini-chart">
                <div className="calendar-mini-grid" />
                <div className="calendar-mini-line line-main" />
                <div className="calendar-mini-point" style={{ left: '38%', top: '42%' }} />
                <div className="calendar-mini-date-label" style={{ left: '32%', top: '72%' }}>Mar 29</div>
                <div className="calendar-mini-date-label" style={{ left: '68%', top: '72%' }}>Apr 8</div>
              </div>

              <div className="calendar-summary-row">
                <div className="calendar-summary-value">
                  <strong>+ 19.23%</strong>
                  <span>Last updated</span>
                </div>
                <div className="calendar-summary-meta">Today, 08:49 AM</div>
              </div>
            </section>

            <section className="calendar-panel calendar-balance">
              <div className="calendar-panel-header">
                <div>
                  <h2>Total Balance</h2>
                  <small>The sum of all amounts on my wallet</small>
                </div>
                <button type="button">US Dollar</button>
              </div>

              <div className="calendar-balance-total-row">
                <strong>$ 23,094.57</strong>
                <span>- 37.16 %</span>
              </div>

              <div className="calendar-balance-foot">
                <small>Yearly avg: $ 34,902.19</small>
                <button type="button">How it works?</button>
              </div>

              <div className="calendar-balance-visual">
                <div className="calendar-balance-orbit" />
              </div>
            </section>

            <aside className="calendar-panel calendar-side-box">
              <div className="calendar-panel-header compact">
                <div>
                  <h2>Ads</h2>
                  <small>Powered by Carbon</small>
                </div>
                <button type="button">Next →</button>
              </div>

              <div className="calendar-cta-box">
                <div className="calendar-cta-badge">40%</div>
                <p>Let’s go Premium with</p>
                <button type="button">Get started</button>
              </div>
            </aside>
          </div>

          <div className="calendar-bottom-row">
            <section className="calendar-panel calendar-campaigns">
              <div className="calendar-panel-header small">
                <h2>Popular Campaigns</h2>
                <button type="button">All</button>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Name</th>
                    <th>Admin</th>
                    <th>Date Added</th>
                    <th>Business</th>
                    <th>Followers</th>
                    <th>Status</th>
                    <th>Operation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>#1</td>
                    <td>BO Adre...</td>
                    <td>Samuel</td>
                    <td>02/14/2019</td>
                    <td>Advertising</td>
                    <td>1.9k</td>
                    <td><span className="badge badge-live">Public</span></td>
                    <td><button type="button">Join</button></td>
                  </tr>
                  <tr>
                    <td>#2</td>
                    <td>Pela Des...</td>
                    <td>Hossen</td>
                    <td>09/23/2017</td>
                    <td>Design Agency</td>
                    <td>3.4k</td>
                    <td><span className="badge badge-live">Public</span></td>
                    <td><button type="button">Join</button></td>
                  </tr>
                  <tr>
                    <td>#3</td>
                    <td>Emma Fa...</td>
                    <td>Maria</td>
                    <td>04/05/2023</td>
                    <td>Social</td>
                    <td>2.1k</td>
                    <td><span className="badge badge-private">Private</span></td>
                    <td><button type="button">Request</button></td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        </main>
      </div>
    </section>
  );
}
