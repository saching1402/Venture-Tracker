/**
 * Cycle (Bubble Check): is late-2026 venture a 2021-style bubble? Verdict, froth gauges, 2000 vs 2021 vs 2026,
 * valuation tape, the public-market sell-off, historical parallels, market structure (frontier vs open-weight),
 * scenarios + prognosis, and where to invest ahead of the trend (early GPs at $10-50M entry, under-hyped themes).
 * Content: src/data/cycle.json (researched, sourced; labels HARD / REPORTED / ESTIMATE). PDF briefing linked at the top.
 */
import { useState } from 'react'
import { Card, Kpi } from '../components/ui'
import cycle from '../data/cycle.json'

type Read = 'hot' | 'warm' | 'ok' | 'cool'
interface Src { label: string; url: string }
interface Gauge { indicator: string; now: string; then: string; read: Read; note: string; source?: Src }
interface Row { dimension: string; y2000: string; y2021: string; y2026: string; read: Read }
interface Val { company: string; round: string; date: string; post_money: string; revenue: string; multiple: string; label: string; source?: Src }
interface Parallel { episode: string; years: string; what: string; drawdown: string; lesson: string; sources?: Src[] }
interface Scenario { name: string; odds: string; what: string; signposts: string[]; implication: string }
interface Prog { segment: string; view: string; read: Read }
interface Gp { firm: string; stage: string; check: string; entry: string; examples: string; thesis: string; url?: string }
interface Theme { theme: string; why_now: string; tam: string; hype: 'early' | 'mid' | 'late'; entry: string; examples: string; gps: string }
interface Voice { who: string; firm: string; date: string; view: string; quote: string; url?: string }
interface Move { asset: string; move: string; period: string; note: string; source?: Src }
interface Data {
  as_of: string; pdf?: string
  verdict: { label: string; score: number; headline: string; summary: string; one_liner: string[] }
  kpis: { label: string; value: string; sub: string }[]
  gauges: Gauge[]; compare: Row[]; valuations: Val[]
  public: { summary: string; moves: Move[]; timeline: { date: string; event: string }[]; transmission: string[] }
  parallels: Parallel[]
  structure: { summary: string; points: { title: string; body: string }[]; open_weight: string[] }
  voices: Voice[]
  debate: { bull: string[]; bear: string[] }
  scenarios: Scenario[]; prognosis: Prog[]
  early: { summary: string; gps: Gp[]; themes: Theme[]; entry_rules: string[] }
  playbook: { title: string; body: string }[]
  signposts: string[]
  sources: Src[]
}
const D = cycle as unknown as Data

const READ: Record<Read, string> = { hot: 'Frothy', warm: 'Elevated', ok: 'Healthy', cool: 'Cheap' }
function ReadTag({ r }: { r: Read }) { return <span className={`cy-read cy-${r}`}>{READ[r]}</span> }
const A = ({ s }: { s?: Src }) => s?.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a> : <>{s?.label}</>

function Meter({ score, label }: { score: number; label: string }) {
  return (
    <div className="cy-meter" aria-label={`Froth meter ${score} of 100: ${label}`}>
      <div className="cy-meter-bar"><span style={{ left: `${Math.max(0, Math.min(100, score))}%` }} /></div>
      <div className="cy-meter-ax"><span>Cheap</span><span>Fair</span><span>Elevated</span><span>Bubble</span></div>
    </div>
  )
}

const SECTIONS: [string, string][] = [
  ['verdict', 'Verdict'], ['gauges', 'Froth gauges'], ['compare', '2000 vs 2021 vs 2026'], ['tape', 'Valuation tape'],
  ['public', 'Public sell-off'], ['parallels', 'History'], ['structure', 'Market structure'], ['voices', 'GP views'],
  ['scenarios', 'Scenarios'], ['early', 'Invest ahead of the trend'], ['playbook', 'Playbook'], ['sources', 'Sources'],
]

export default function Cycle() {
  const [hype, setHype] = useState<'' | 'early' | 'mid' | 'late'>('')
  const v = D.verdict
  const jump = (id: string) => document.getElementById(`cy-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <div className="cy" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 360px' }}>
          <div className="sec-title">Cycle · Is this 2021 again?</div>
          <div className="sec-sub" style={{ marginBottom: 0 }}>Bubble check on late-2026 venture and AI valuations, what history says, and how to invest ahead of the next trend. As of {D.as_of}.</div>
        </div>
        {D.pdf && <a className="btn btn-primary" href={D.pdf} target="_blank" rel="noopener noreferrer">Download PDF briefing</a>}
      </div>

      <nav className="cy-nav" aria-label="Sections">{SECTIONS.map(([id, l]) => <button key={id} className="chip" onClick={() => jump(id)}>{l}</button>)}</nav>

      <section id="cy-verdict" className="tr-brief">
        <div className="tr-brief-main">
          <div className="eyebrow">Verdict · {v.label}</div>
          <h2>{v.headline}</h2>
          <p>{v.summary}</p>
          <Meter score={v.score} label={v.label} />
        </div>
        <div className="tr-brief-side">
          <div className="eyebrow">In one minute</div>
          <ol className="cy-ol">{v.one_liner.map(x => <li key={x}>{x}</li>)}</ol>
        </div>
      </section>

      <div className="atl-kpis">{D.kpis.map((k, i) => <Kpi key={k.label} label={k.label} value={k.value} sub={k.sub} dark={i === 0} gold={i === 1} />)}</div>

      <div id="cy-gauges"><Card title="Froth gauges: where it looks like 2021 and where it doesn't">
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Indicator</th><th>Now (2026)</th><th>Reference point</th><th>Read</th><th>So what</th></tr></thead>
          <tbody>{D.gauges.map(g => <tr key={g.indicator}><td><b>{g.indicator}</b>{g.source && <div className="sub"><A s={g.source} /></div>}</td><td>{g.now}</td><td className="sub">{g.then}</td><td><ReadTag r={g.read} /></td><td className="sub">{g.note}</td></tr>)}</tbody></table></div>
      </Card></div>

      <div id="cy-compare"><Card title="Dot-com 2000 vs 2021 vs AI 2026">
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Dimension</th><th>2000</th><th>2021</th><th>2026</th><th>2026 read</th></tr></thead>
          <tbody>{D.compare.map(r => <tr key={r.dimension}><td><b>{r.dimension}</b></td><td className="sub">{r.y2000}</td><td className="sub">{r.y2021}</td><td>{r.y2026}</td><td><ReadTag r={r.read} /></td></tr>)}</tbody></table></div>
      </Card></div>

      <div id="cy-tape"><Card title="Valuation tape: what's being paid">
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Company</th><th>Round · date</th><th>Post-money</th><th>Revenue / ARR at the time</th><th>Multiple</th><th>Label</th></tr></thead>
          <tbody>{D.valuations.map(x => <tr key={x.company + x.date}><td><b>{x.company}</b>{x.source && <div className="sub"><A s={x.source} /></div>}</td><td>{x.round}<div className="sub">{x.date}</div></td><td>{x.post_money}</td><td>{x.revenue}</td><td><b>{x.multiple}</b></td><td className="sub">{x.label}</td></tr>)}</tbody></table></div>
        <p className="note" style={{ marginTop: 6 }}>Multiple = post-money ÷ annualised revenue at the time of the round. "n/m" = pre-revenue or not meaningful.</p>
      </Card></div>

      <div id="cy-public"><Card title="The public-market sell-off and how it reaches private companies">
        <p style={{ marginTop: 0 }}>{D.public.summary}</p>
        <div className="cy-2col">
          <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Asset</th><th>Move</th><th>Period</th></tr></thead>
            <tbody>{D.public.moves.map(m => <tr key={m.asset}><td><b>{m.asset}</b><div className="sub">{m.note}{m.source && <> · <A s={m.source} /></>}</div></td><td><b>{m.move}</b></td><td className="sub">{m.period}</td></tr>)}</tbody></table></div>
          <div>
            <div className="mm-seg-nm">Timeline</div>
            <ul className="cy-tl">{D.public.timeline.map(t => <li key={t.date + t.event}><span>{t.date}</span>{t.event}</li>)}</ul>
            <div className="mm-seg-nm" style={{ marginTop: 10 }}>Transmission to private rounds</div>
            <ul className="plain cy-ul">{D.public.transmission.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      </Card></div>

      <div id="cy-parallels"><Card title="History: what happened after past valuation booms">
        <div className="cy-cards">{D.parallels.map(p => (
          <div key={p.episode} className="cy-card">
            <div className="cy-card-hd"><b>{p.episode}</b><span className="sub">{p.years}</span></div>
            <p>{p.what}</p>
            <div className="cy-dd">{p.drawdown}</div>
            <p className="cy-lesson"><b>Lesson: </b>{p.lesson}</p>
            {p.sources?.length ? <div className="sub">{p.sources.map((s, i) => <span key={s.url}>{i ? ' · ' : ''}<A s={s} /></span>)}</div> : null}
          </div>
        ))}</div>
      </Card></div>

      <div id="cy-structure"><Card title="Market structure: frontier labs, open-weight models and who captures value">
        <p style={{ marginTop: 0 }}>{D.structure.summary}</p>
        <div className="cy-cards">{D.structure.points.map(p => <div key={p.title} className="cy-card"><b>{p.title}</b><p>{p.body}</p></div>)}</div>
        <div className="mm-seg-nm" style={{ marginTop: 12 }}>Open-weight models: how disruptive?</div>
        <ul className="plain cy-ul">{D.structure.open_weight.map(t => <li key={t}>{t}</li>)}</ul>
      </Card></div>

      <div id="cy-voices"><Card title="What leading GPs and analysts are saying">
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Who</th><th>View</th><th>In their words</th></tr></thead>
          <tbody>{D.voices.map(x => <tr key={x.who + x.date}><td><b>{x.who}</b><div className="sub">{x.firm} · {x.date}</div></td><td>{x.view}</td><td className="sub">"{x.quote}"{x.url && <> · <a href={x.url} target="_blank" rel="noopener noreferrer">source</a></>}</td></tr>)}</tbody></table></div>
        <div className="cy-2col" style={{ marginTop: 12 }}>
          <div className="cy-case cy-bull"><div className="mm-seg-nm">Not a bubble (bull case)</div><ul className="plain cy-ul">{D.debate.bull.map(t => <li key={t}>{t}</li>)}</ul></div>
          <div className="cy-case cy-bear"><div className="mm-seg-nm">Bubble (bear case)</div><ul className="plain cy-ul">{D.debate.bear.map(t => <li key={t}>{t}</li>)}</ul></div>
        </div>
      </Card></div>

      <div id="cy-scenarios"><Card title="Scenarios for the next 12-24 months, and the prognosis by segment">
        <div className="cy-cards">{D.scenarios.map(s => (
          <div key={s.name} className="cy-card">
            <div className="cy-card-hd"><b>{s.name}</b><span className="cy-odds">{s.odds}</span></div>
            <p>{s.what}</p>
            <div className="sub"><b>Watch for:</b> {s.signposts.join('; ')}</div>
            <p className="cy-lesson"><b>For us: </b>{s.implication}</p>
          </div>
        ))}</div>
        <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="mini-tbl cy-tbl"><thead><tr><th>Segment</th><th>Prognosis</th><th>Read</th></tr></thead>
          <tbody>{D.prognosis.map(p => <tr key={p.segment}><td><b>{p.segment}</b></td><td>{p.view}</td><td><ReadTag r={p.read} /></td></tr>)}</tbody></table></div>
      </Card></div>

      <div id="cy-early"><Card title="Invest ahead of the trend: early GPs writing small cheques at sane prices" right={
        <div className="toggle-bar" role="tablist" aria-label="Hype stage" style={{ marginBottom: 0 }}>
          {(['', 'early', 'mid', 'late'] as const).map(h => <button key={h || 'all'} role="tab" aria-selected={hype === h} className={`tog-btn${hype === h ? ' on' : ''}`} onClick={() => setHype(h)}>{h ? `${h[0].toUpperCase()}${h.slice(1)} hype` : 'All themes'}</button>)}
        </div>}>
        <p style={{ marginTop: 0 }}>{D.early.summary}</p>
        <div className="mm-seg-nm">Themes with very large markets that are earlier in the hype cycle</div>
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Theme</th><th>Why now</th><th>Market</th><th>Hype</th><th>Sane entry</th><th>Examples</th><th>GPs active</th></tr></thead>
          <tbody>{D.early.themes.filter(t => !hype || t.hype === hype).map(t => <tr key={t.theme}><td><b>{t.theme}</b></td><td className="sub">{t.why_now}</td><td className="sub">{t.tam}</td><td><span className={`cy-hype cy-h-${t.hype}`}>{t.hype}</span></td><td>{t.entry}</td><td className="sub">{t.examples}</td><td className="sub">{t.gps}</td></tr>)}</tbody></table></div>
        <div className="mm-seg-nm" style={{ marginTop: 12 }}>GPs underwriting at $10-50M entry valuations</div>
        <div className="tbl-wrap"><table className="mini-tbl cy-tbl"><thead><tr><th>Firm</th><th>Stage · cheque</th><th>Typical entry</th><th>Recent examples</th><th>Thesis</th></tr></thead>
          <tbody>{D.early.gps.map(g => <tr key={g.firm}><td><b>{g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer">{g.firm}</a> : g.firm}</b></td><td className="sub">{g.stage}<br />{g.check}</td><td>{g.entry}</td><td className="sub">{g.examples}</td><td className="sub">{g.thesis}</td></tr>)}</tbody></table></div>
        <div className="mm-seg-nm" style={{ marginTop: 12 }}>What a sane entry looks like</div>
        <ul className="plain cy-ul">{D.early.entry_rules.map(t => <li key={t}>{t}</li>)}</ul>
      </Card></div>

      <div id="cy-playbook"><Card title="Playbook: how to act on this">
        <div className="cy-cards">{D.playbook.map((p, i) => <div key={p.title} className="cy-card"><div className="cy-num">{i + 1}</div><b>{p.title}</b><p>{p.body}</p></div>)}</div>
        <div className="mm-seg-nm" style={{ marginTop: 12 }}>Signposts to watch monthly</div>
        <ul className="plain cy-ul">{D.signposts.map(t => <li key={t}>{t}</li>)}</ul>
      </Card></div>

      <div id="cy-sources"><Card title={`Sources (${D.sources.length})`}>
        <ul className="plain cy-src">{D.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}</ul>
        <p className="note">Figures carry HARD (filing / company release), REPORTED (press) or ESTIMATE labels. This is analysis, not investment advice.</p>
      </Card></div>
    </div>
  )
}
