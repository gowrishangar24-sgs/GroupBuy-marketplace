function AuthLayout({ title, description, children }) {
  return (
    <main className="auth-page">
      <div className="auth-shell container">
        <section className="auth-showcase">
          <div className="auth-showcase-glow" />
          <div className="auth-brand">
            <span className="auth-brand-mark"><i className="bi bi-bag-heart-fill" /></span>
            <span>Group<span>Buy</span></span>
          </div>

          <div className="auth-showcase-content">
            <p className="auth-showcase-eyebrow">A BETTER WAY TO BUY</p>
            <h1>Better things happen when we shop together.</h1>
            <p className="auth-showcase-copy">
              Join a live group, watch the price drop, and make the next great find a shared win.
            </p>

            <div className="auth-benefits">
              <div className="auth-benefit">
                <span><i className="bi bi-graph-down-arrow" /></span>
                <div><strong>Prices that move with the group</strong><small>Unlock lower tiers as more people join.</small></div>
              </div>
              <div className="auth-benefit">
                <span><i className="bi bi-people" /></span>
                <div><strong>Good finds, shared</strong><small>Join shoppers who are buying together.</small></div>
              </div>
              <div className="auth-benefit">
                <span><i className="bi bi-lightning-charge" /></span>
                <div><strong>One clear deal at a time</strong><small>See the group goal and savings up front.</small></div>
              </div>
            </div>
          </div>

          <div className="auth-floating-note">
            <span className="auth-note-icon"><i className="bi bi-unlock-fill" /></span>
            <span><small>GROUP MILESTONE</small><strong>Next tier, together.</strong></span>
            <span className="auth-note-arrow"><i className="bi bi-arrow-up-right" /></span>
          </div>
          <div className="auth-showcase-footer">
            <span><i className="bi bi-shield-check me-2" />Group pricing, made clear.</span>
            <span>01 / 03</span>
          </div>
        </section>

        <section className="auth-form-side">
          <div className="auth-form-heading">
            <span className="auth-form-kicker">GROUPBUY MARKETPLACE</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <div className="auth-form-card">
            {children}
          </div>
          <p className="auth-form-footnote">
            <i className="bi bi-lock me-1" /> Your account details stay private and secure.
          </p>
        </section>
      </div>
    </main>
  );
}

export default AuthLayout;
