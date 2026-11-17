export default function ProfilePage() {
  return (
    <section className="profile-vault-page" aria-label="Vue du profil vault">
      <header className="profile-vault-topbar">
        <div className="profile-vault-brand">
          <span className="profile-vault-mark">✦</span>
          <span>Calmness</span>
        </div>

        <nav className="profile-vault-nav" aria-label="Navigation principale">
          <button type="button">Dashboard</button>
          <button type="button">Earn</button>
          <button type="button">Borrow</button>
          <button type="button">Bridge</button>
          <button type="button">Bond</button>
          <button type="button">Polkadot Node</button>
          <button type="button">Explorer</button>
        </nav>

        <button type="button" className="profile-vault-wallet">Connect Wallet</button>
      </header>

      <div className="profile-vault-metrics-row">
        <div className="profile-vault-metric muted">
          <span>Overview</span>
          <strong>Kusama</strong>
          <small>▼</small>
        </div>
        <div className="profile-vault-metric">
          <span>Price</span>
          <strong>$40.91</strong>
          <em>↗</em>
        </div>
        <div className="profile-vault-metric">
          <span>mCap</span>
          <strong>$346,391,643</strong>
        </div>
        <div className="profile-vault-metric">
          <span>Fully Diluted Mark Cap</span>
          <strong>$394,694,494</strong>
        </div>
        <div className="profile-vault-metric">
          <span>Volume in the last 24 hours</span>
          <strong>$13,624,541</strong>
        </div>
        <div className="profile-vault-metric">
          <span>Circulating Supply</span>
          <strong>8,470,098.06 SKSM</strong>
        </div>
      </div>

      <section className="profile-vault-hero">
        <div className="profile-vault-hero-left">
          <span className="profile-vault-kicker">Total Value Locked</span>
          <h1>$502,660,831.01</h1>
        </div>

        <div className="profile-vault-hero-right">
          <div className="profile-vault-pill">
            <span>Total Staked SCAL</span>
            <strong>510,346,444</strong>
            <small>$48M</small>
          </div>
          <div className="profile-vault-pill">
            <span>Next Distribution Start</span>
            <strong>1w 23h 33m</strong>
          </div>
        </div>
      </section>

      <div className="profile-vault-cards">
        <article className="profile-vault-card hero-card">
          <div className="profile-vault-card-graph">
            <div className="profile-vault-grid" />
            <div className="profile-vault-bars" />
            <div className="profile-vault-spark" />
            <span className="profile-vault-tag">19.26% APY</span>
          </div>
          <div className="profile-vault-card-copy">
            <h2>Governance</h2>
            <p>
              Can be used to borrow Optimism stablecoins from Calmness. The protocol requires users to
              provide asset tokens as collateral before making a loan.
            </p>
          </div>
        </article>

        <article className="profile-vault-card hero-card">
          <div className="profile-vault-card-graph subtle">
            <div className="profile-vault-grid" />
            <div className="profile-vault-bars" />
            <div className="profile-vault-spark secondary" />
          </div>
          <div className="profile-vault-card-copy">
            <h2>Earn with your assets</h2>
            <p>
              Provides a savings account interface to earn Calmness yield on Polkadot stablecoins. It allows
              users to deposit and withdraw DOT stablecoin.
            </p>
          </div>
        </article>

        <article className="profile-vault-card hero-card">
          <div className="profile-vault-card-graph subtle">
            <div className="profile-vault-grid" />
            <div className="profile-vault-bars" />
            <div className="profile-vault-spark tertiary" />
          </div>
          <div className="profile-vault-card-copy">
            <h2>Borrow Stablecoins</h2>
            <p>
              Can be used to borrow Polkadot stablecoins from Calmness. The protocol requires users to
              provide asset tokens as collateral before making a loan.
            </p>
          </div>
        </article>
      </div>

      <section className="profile-vault-table-panel">
        <div className="profile-vault-table-toolbar">
          <div className="toolbar-chip">
            <span>Source Token</span>
            <div className="toolbar-select">
              <span className="token-token token-usdc">●</span>
              <span>USDC</span>
              <small>▾</small>
            </div>
          </div>

          <div className="toolbar-chip">
            <span>Source Network</span>
            <div className="toolbar-select">
              <span className="token-token token-polkadot">◈</span>
              <span>Polkadot</span>
              <small>▾</small>
            </div>
          </div>

          <div className="toolbar-chip">
            <span>Destination Tokens</span>
            <div className="toolbar-select light">
              <span>All Tokens</span>
              <small>▾</small>
            </div>
          </div>

          <div className="toolbar-chip">
            <span>Destination network</span>
            <div className="toolbar-select light">
              <span>All Chains</span>
              <small>▾</small>
            </div>
          </div>

          <button type="button" className="toolbar-clear">Clear all</button>
        </div>

        <div className="profile-vault-table-wrap">
          <table className="profile-vault-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>From</th>
                <th>To</th>
                <th>Amount</th>
                <th>Value</th>
                <th>Account</th>
                <th>Tx Hash</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <span className="token-inline"><span className="token-pair token-usdc">●</span> USDC</span>
                  <span className="token-arrow">→</span>
                  <span className="token-inline"><span className="token-pair token-usdt">◉</span> USDT</span>
                </td>
                <td>
                  <span className="token-inline small"><span className="token-pair token-dot">◈</span> Polkadot</span>
                </td>
                <td>
                  <span className="token-inline small"><span className="token-pair token-matic">◌</span> Matic</span>
                </td>
                <td>1,094.04</td>
                <td>$1100.00</td>
                <td>0x6d51...15d</td>
                <td>0x03e1176...a6</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

