type Accent = 'blue' | 'yellow' | 'green' | 'neutral' | 'red'

const accentTop: Record<Accent, string> = {
  blue: 'var(--signal-blue)',
  yellow: 'var(--signal-yellow)',
  green: 'var(--signal-green)',
  red: 'var(--signal-red)',
  neutral: 'var(--ink)',
}

function Node({
  title,
  detail,
  accent = 'neutral',
  mono,
  className = '',
}: {
  title: string
  detail?: string
  accent?: Accent
  mono?: boolean
  className?: string
}) {
  return (
    <div
      className={`lp-hiw__node${mono ? ' lp-hiw__node--mono' : ''} ${className}`.trim()}
      style={{['--lp-accent' as string]: accentTop[accent]}}
    >
      <div className="lp-hiw__node-title">{title}</div>
      {detail ? <p className="lp-hiw__node-detail">{detail}</p> : null}
    </div>
  )
}

function DownArrow({label}: {label?: string}) {
  return (
    <div className="lp-hiw__vlink" aria-hidden>
      <span className="lp-hiw__vlink-line" />
      {label ? <span className="lp-hiw__vlink-label">{label}</span> : null}
    </div>
  )
}

function RightArrow({label}: {label?: string}) {
  return (
    <div className="lp-hiw__hlink" aria-hidden>
      {label ? <span className="lp-hiw__hlink-label">{label}</span> : null}
      <span className="lp-hiw__hlink-line" />
    </div>
  )
}

/** Portfolio-only explainer for /work/logiparty — copy lives in code (AGENTS.md). */
export default function LogiPartyHowItWorksDiagram() {
  return (
    <figure className="lp-hiw">
      <figcaption className="sr-only">
        How LogiParty works: one Next.js app on production and demo hosts, who uses each, request
        routing, job lifecycle, and the public Northline demo.
      </figcaption>

      <p className="lp-hiw__lede">
        One Next.js app, deployed twice: the real product on{' '}
        <span className="lp-hiw__mono">logiparty.com</span> and each company&apos;s subdomain, and a
        public demo where every visitor gets a private copy of a sample company. Accounts are
        invite-only — no public signup.
      </p>

      <ul className="lp-hiw__legend" aria-label="Color key">
        <li>
          <span className="lp-hiw__swatch lp-hiw__swatch--blue" aria-hidden />
          Production
        </li>
        <li>
          <span className="lp-hiw__swatch lp-hiw__swatch--yellow" aria-hidden />
          Public demo
        </li>
        <li>
          <span className="lp-hiw__swatch lp-hiw__swatch--green" aria-hidden />
          Shared services
        </li>
      </ul>

      <section className="lp-hiw__panel" aria-labelledby="lp-hiw-arch">
        <h3 className="lp-hiw__panel-title" id="lp-hiw-arch">
          Who uses what
        </h3>
        <div className="lp-hiw__people">
          <div className="lp-hiw__person">
            <Node title="Prospect" detail="Browses marketing" accent="neutral" />
            <DownArrow />
            <Node title="logiparty.com" detail="Pricing, demo links, lead form" accent="blue" mono />
          </div>
          <div className="lp-hiw__person">
            <Node title="Company team" detail="Admin, manager, crew" accent="neutral" />
            <DownArrow />
            <Node
              title="{company}.logiparty.com"
              detail="Branded workspace per 3PL"
              accent="blue"
              mono
            />
          </div>
          <div className="lp-hiw__person">
            <Node title="Their client" detail="End customer of the 3PL" accent="neutral" />
            <DownArrow />
            <Node title="Client portal" detail="/portal on the company subdomain" accent="blue" />
          </div>
          <div className="lp-hiw__person">
            <Node title="Demo visitor" detail="No login required" accent="neutral" />
            <DownArrow />
            <Node
              title="logiparty-northline-sandbox.vercel.app"
              detail="Same app, sandbox database"
              accent="yellow"
              mono
            />
          </div>
        </div>

        <div className="lp-hiw__arch">
          <Node
            title="One Next.js codebase"
            detail="Router reads the hostname before every page"
            accent="neutral"
          />
          <DownArrow />
          <div className="lp-hiw__split">
            <div className="lp-hiw__split-col">
              <Node
                title="Production deploy"
                detail="logiparty.com, www, *.logiparty.com"
                accent="blue"
              />
              <DownArrow />
              <Node
                title="Neon production database"
                detail="Postgres with row-level security"
                accent="green"
              />
              <DownArrow />
              <Node title="Staff dashboard" detail="/dashboard or /dashboard/my-jobs" accent="blue" />
            </div>
            <div className="lp-hiw__split-bridge" aria-hidden>
              <span className="lp-hiw__dashed-label">Try the live demo</span>
            </div>
            <div className="lp-hiw__split-col">
              <Node title="Demo deploy" detail="Separate Vercel project and hostname" accent="yellow" />
              <DownArrow />
              <Node
                title="Neon sandbox database"
                detail="Isolated Northline copy per visitor"
                accent="yellow"
              />
              <DownArrow />
              <Node
                title="/demo/launch"
                detail="Creates or reuses your private sample company"
                accent="yellow"
              />
            </div>
          </div>
        </div>

        <p className="lp-hiw__note">
          Postgres RLS keeps one company&apos;s rows away from another. Clients only see their own
          jobs, inventory, quotes, and invoices. Documents use Cloudflare R2; email uses Resend.
        </p>
      </section>

      <section className="lp-hiw__panel" aria-labelledby="lp-hiw-route">
        <h3 className="lp-hiw__panel-title" id="lp-hiw-route">
          Request routing
        </h3>
        <div className="lp-hiw__route">
          <Node title="Request arrives" accent="neutral" />
          <DownArrow />
          <Node title="Which hostname?" accent="neutral" />
          <div className="lp-hiw__route-forks">
            <div className="lp-hiw__route-branch">
              <RightArrow label="logiparty.com / www" />
              <Node title="Marketing pages" detail="/, /pricing, /demo, legal" accent="blue" />
            </div>
            <div className="lp-hiw__route-branch">
              <RightArrow label="demo host" />
              <Node title="/demo/launch" detail="Public demo entry" accent="yellow" />
            </div>
            <div className="lp-hiw__route-branch lp-hiw__route-branch--wide">
              <RightArrow label="company subdomain" />
              <Node title="Company exists?" accent="neutral" />
              <div className="lp-hiw__route-sub">
                <div className="lp-hiw__route-mini">
                  <span className="lp-hiw__route-tag">No</span>
                  <RightArrow />
                  <Node title="Redirect to logiparty.com" accent="red" />
                </div>
                <div className="lp-hiw__route-mini">
                  <span className="lp-hiw__route-tag">Yes</span>
                  <RightArrow />
                  <Node title="Logged in?" accent="neutral" />
                  <span className="lp-hiw__route-tag">No</span>
                  <RightArrow />
                  <Node title="/login" accent="blue" mono />
                </div>
              </div>
              <DownArrow />
              <h4 className="lp-hiw__route-roles">After login, by role</h4>
              <ul className="lp-hiw__roles">
                <li>
                  <strong>Client</strong>
                  <span>/portal</span>
                </li>
                <li>
                  <strong>Crew-only staff</strong>
                  <span>/dashboard/my-jobs</span>
                </li>
                <li>
                  <strong>Manager or admin</strong>
                  <span>/dashboard</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-hiw__panel" aria-labelledby="lp-hiw-jobs">
        <h3 className="lp-hiw__panel-title" id="lp-hiw-jobs">
          Job lifecycle
        </h3>
        <ol className="lp-hiw__jobflow">
          <li>
            <Node
              title="Created"
              detail="Client requests in the portal, staff create one, or an approved quote converts"
              accent="blue"
            />
          </li>
          <li>
            <Node title="Draft" detail="Holds nothing yet" accent="neutral" />
          </li>
          <li>
            <Node
              title="Manager decision"
              detail="Approve to upcoming, or deny"
              accent="neutral"
            />
          </li>
          <li>
            <Node
              title="Upcoming"
              detail="Reserves inventory and vehicle until load-out ends"
              accent="blue"
            />
          </li>
          <li>
            <Node
              title="Assign crew, truck, gear"
              detail="Warehouse records quantity loaded"
              accent="blue"
            />
          </li>
          <li>
            <Node
              title="Ready"
              detail="Set automatically when crew, vehicle, and loads are in place"
              accent="blue"
            />
          </li>
          <li>
            <Node title="Completed" accent="blue" />
          </li>
          <li>
            <Node title="Invoice" detail="Draft through sent and paid" accent="green" />
          </li>
        </ol>
      </section>

      <section className="lp-hiw__panel" aria-labelledby="lp-hiw-demo">
        <h3 className="lp-hiw__panel-title" id="lp-hiw-demo">
          Public demo
        </h3>
        <div className="lp-hiw__demoflow">
          <Node title="Demo link on logiparty.com" detail="Nav, footer, homepage, pricing" accent="yellow" />
          <DownArrow />
          <Node title="/demo/launch" accent="yellow" />
          <DownArrow />
          <Node
            title="Private Northline copy"
            detail="Reuse your cookie-backed copy or create a fresh sample company in the sandbox DB"
            accent="yellow"
          />
          <DownArrow />
          <Node
            title="Signed in as Morgan (manager)"
            detail="Real roles and RLS — switch admin, manager, warehouse, driver, or either client"
            accent="yellow"
          />
          <div className="lp-hiw__demo-controls">
            <Node title="Simulated day" detail="Moves the copy clock" accent="yellow" />
            <Node title="Reset Northline" detail="Wipes your copy" accent="yellow" />
          </div>
          <p className="lp-hiw__note">
            Copies with no visits for two hours are removed by an hourly cleanup job.
          </p>
        </div>
      </section>
    </figure>
  )
}