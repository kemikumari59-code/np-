function FormClosed() {
  const openFrom  = import.meta.env.VITE_FORM_OPEN_FROM  as string | undefined;
  const openUntil = import.meta.env.VITE_FORM_OPEN_UNTIL as string | undefined;

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const now   = Date.now();
  const from  = openFrom  ? new Date(openFrom).getTime()  : null;
  const until = openUntil ? new Date(openUntil).getTime() : null;

  let heading = "Applications Closed";
  let sub     = "The membership registration window is currently closed.";
  let extra: string | null = null;

  if (from && until) {
    if (now < from) {
      heading = "Applications Not Open Yet";
      sub     = `The membership registration window opens on ${fmt(openFrom!)}`;
      extra   = `Registrations close on ${fmt(openUntil!)}`;
    } else if (now > until) {
      heading = "Applications Closed";
      sub     = `The registration window closed on ${fmt(openUntil!)}`;
      extra   = "We hope to see you in the next cycle!";
    }
  }

  return (
    <section className="shell closed-shell">
      <header className="topbar card">
        <h1>Navprayas&apos;25 Membership Form</h1>
        <p>A Platform To Learn, Grow, And Serve-Together.</p>
      </header>

      <div className="closed-body card">
        <div className="closed-icon" aria-hidden="true">🔒</div>

        <h2 className="closed-heading">{heading}</h2>
        <p className="closed-sub">{sub}</p>
        {extra && <p className="closed-extra">{extra}</p>}

        <div className="closed-divider" />

        <p className="closed-contact">
          Have questions?{" "}
          <a href="mailto:support@navprayas.org" className="closed-link">
            support@navprayas.org
          </a>
        </p>

        <div className="closed-pills">
          <div className="pill">
            <span>Membership Fee:</span> Rs 100
          </div>
          <div className="pill">
            <span>Validity:</span> 4 Years
          </div>
        </div>
      </div>

      <footer className="foot-space" />
    </section>
  );
}

export default FormClosed;
