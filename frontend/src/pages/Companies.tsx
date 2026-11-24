import { useEffect, useMemo, useState } from 'react'
import DataTable, { type Col } from '../components/DataTable'
import { AddButton, ResearchBadge } from '../components/Research'
import { ProfilesBulkButton } from '../components/Profile'
import { GpChips, Select, Star, StatusPill } from '../components/ui'
import { clip, downloadCsv, money, num, uniq, xmult } from '../lib/format'
import { go } from '../lib/route'
import { useData } from '../store/data'
import type { CompanyRow } from '../types'
import { Logo, WithLogo } from '../components/Logo'

const DAY = 86_400_000
/** Days since an ISO date (null when missing). */
export function daysAgo(iso: string): number | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isNaN(t) ? null : Math.floor((Date.now() - t) / DAY)
}
const NEW_DAYS = 14
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function fmtDay(iso: string) {
  const d = daysAgo(iso)
  if (d === null) return '—'
  if (d <= 0) return 'Today'
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d} days ago`
  const [y, m, dd] = iso.slice(0, 10).split('-')
  return `${Number(dd)} ${MONTHS[Number(m) - 1] ?? ''} ${y}`
}

export function companyCols(): Col<CompanyRow>[] {
  return [
    { key: 'w', header: '', cell: c => <Star kind="company" id={c.id} /> },
    { key: 'name', header: 'Company', sort: c => c.name, wrap: true,
      cell: c => <WithLogo logo={<Logo url={c.website} name={c.name} size={26} />}><div className="nm">{c.name}{(daysAgo(c.added_on) ?? 99) <= NEW_DAYS && <span className="badge badge-gold co-new" title={`Added ${c.added_on}`}>New</span>}<ResearchBadge status={c.research_status} /></div><div className="sub">{clip(c.description, 90) || (c.research_status ? 'Profile being researched…' : '')}</div></WithLogo> },
    { key: 'sector', header: 'Sector', sort: c => c.sector, cell: c => <>{c.sector}<div className="sub">{c.focus_tags[0] ?? ''}</div></> },
    { key: 'status', header: 'Status', sort: c => c.status, cell: c => <StatusPill status={c.status} /> },
    { key: 'val', header: 'Valuation', numeric: true, sort: c => c.latest_valuation_usd_bn,
      cell: c => <>{money(c.latest_valuation_usd_bn)}<div className="sub">{c.valuation_stale && <span className="stale">stale</span>}{c.valuation_date}</div></> },
    { key: 'step', header: 'Step-up', numeric: true, title: 'Latest valuation ÷ earliest recorded post-money',
      sort: c => (c.legacy ? null : c.step_up_x),
      cell: c => c.legacy ? <span className="sub">legacy</span> : c.step_up_x ? <><span className="pos">{xmult(c.step_up_x)}</span><div className="sub">since {(c.first_mark_date || '').slice(0, 4)}</div></> : '—' },
    { key: 'rev', header: 'ARR / Rev.', numeric: true, sort: c => c.revenue_usd_bn,
      cell: c => num(c.revenue_usd_bn) !== null ? <>{money(c.revenue_usd_bn)}<div className="sub">{clip(c.revenue_metric, 26)} {c.revenue_date}</div></> : '—' },
    { key: 'evrev', header: 'Val / Rev', numeric: true, sort: c => c.ev_rev_x, cell: c => xmult(c.ev_rev_x) },
    { key: 'growth', header: 'Growth', wrap: true, cell: c => <span title={c.growth}>{clip(c.growth, 60) || '—'}</span> },
    { key: 'raised', header: 'Raised', numeric: true, sort: c => c.total_raised_usd_bn, cell: c => money(c.total_raised_usd_bn) },
    { key: 'gps', header: 'Tracked managers', wrap: true, sort: c => c.tracked_gp_ids.length, cell: c => <GpChips ids={c.tracked_gp_ids} /> },
    { key: 'added', header: 'Added', numeric: true, title: 'When the company entered the tracker', sort: c => c.added_on || null,
      cell: c => <span title={c.added_on}>{fmtDay(c.added_on)}</span> },
    { key: 'updated', header: 'Updated', numeric: true, wrap: true, title: 'Latest change: new round or valuation, revenue, status, new investor, profile',
      sort: c => c.updated_on || null,
      cell: c => <span title={c.last_change || c.updated_on}>{fmtDay(c.updated_on)}{c.last_change && <div className="sub">{clip(c.last_change, 48)}</div>}</span> },
  ]
}

const CHANGED_OPTS: [string, string][] = [['added7', 'Added in last 7 days'], ['added30', 'Added in last 30 days'],
  ['updated7', 'Updated in last 7 days'], ['updated30', 'Updated in last 30 days']]
const SORT_OPTS: [string, string][] = [['val', 'Sort: valuation'], ['updated', 'Sort: recently updated'], ['added', 'Sort: recently added'],
  ['name', 'Sort: name A-Z'], ['raised', 'Sort: raised']]
const SORT_KEYS: Record<string, true> = { val: true, updated: true, added: true, name: true, raised: true }
function changedOk(c: CompanyRow, k: string) {
  if (!k) return true
  const d = daysAgo(k.startsWith('added') ? c.added_on : c.updated_on)
  return d !== null && d <= (k.endsWith('30') ? 30 : 7)
}

const VAL_OPTS: [string, string][] = [['1', '≥ $1B'], ['5', '≥ $5B'], ['10', '≥ $10B'], ['50', '≥ $50B'], ['100', '≥ $100B']]

export default function Companies() {
  const { companies, managers, watch, meta } = useData()
  const [f, setF] = useState({ q: '', sector: '', focus: '', status: '', gp: '', minv: '', w: false, legacy: false, changed: '' })
  const [sortBy, setSortBy] = useState<string>(() => { try { return localStorage.getItem('co-sort') || 'val' } catch { return 'val' } })
  useEffect(() => { try { localStorage.setItem('co-sort', sortBy) } catch { /* private mode */ } }, [sortBy])
  const set = (k: keyof typeof f) => (v: string | boolean) => setF(s => ({ ...s, [k]: v }))

  const rows = useMemo(() => {
    const q = f.q.toLowerCase(), minv = num(f.minv)
    return companies.filter(c =>
      (!f.sector || c.sector === f.sector) && (!f.focus || c.focus_tags.includes(f.focus)) &&
      (!f.status || (c.status || 'Private').toLowerCase().startsWith(f.status.toLowerCase())) &&
      (!f.gp || c.tracked_gp_ids.includes(f.gp)) && (minv === null || (c.latest_valuation_usd_bn ?? 0) >= minv) &&
      (!f.w || watch.companies.includes(c.id)) && (f.legacy || !c.legacy || !!q) && changedOk(c, f.changed) &&
      (!q || [c.name, c.description, c.ceo, c.hq, c.other_investors.join(' ')].join(' ').toLowerCase().includes(q)))
  }, [companies, f, watch.companies])

  const recent = useMemo(() => ({
    added: companies.filter(c => (daysAgo(c.added_on) ?? 99) <= 7).length,
    updated: companies.filter(c => (daysAgo(c.updated_on) ?? 99) <= 7).length,
  }), [companies])
  const show = (changed: string, sort: string) => { setF(s => ({ ...s, changed })); setSortBy(sort) }

  const total = rows.reduce((s, c) => s + (c.valuation_stale || c.legacy ? 0 : c.latest_valuation_usd_bn ?? 0), 0)
  const mgrName = Object.fromEntries(managers.map(m => [m.id, m.name]))

  function exportCsv() {
    downloadCsv(`gp-atlas-companies-${meta?.asof ?? 'export'}.csv`,
      ['Company', 'Sector', 'Focus', 'Status', 'Valuation $bn', 'Valuation date', 'Label', 'ARR/Rev $bn', 'Metric', 'Rev date', 'Growth',
        'Profitability', 'Raised $bn', 'Step-up x', 'Val/Rev x', 'Tracked managers', 'Other investors', 'CEO', 'HQ', 'Founded', 'Description'],
      rows.map(c => [c.name, c.sector, c.focus_tags.join('; '), c.status, c.latest_valuation_usd_bn, c.valuation_date, c.valuation_label,
        c.revenue_usd_bn, c.revenue_metric, c.revenue_date, c.growth, c.profitability, c.total_raised_usd_bn, c.step_up_x, c.ev_rev_x,
        c.tracked_gp_ids.map(id => mgrName[id] ?? id).join('; '), c.other_investors.join('; '), c.ceo, c.hq, c.founded, c.description]))
  }

  return (
    <>
      {(recent.added > 0 || recent.updated > 0) && (
        <div className="co-recent" role="status">
          <b>Last 7 days:</b>
          {recent.added > 0 && <button className="linkish" onClick={() => show('added7', 'added')}>{recent.added} new {recent.added === 1 ? 'company' : 'companies'}</button>}
          {recent.added > 0 && recent.updated > 0 && <span>·</span>}
          {recent.updated > 0 && <button className="linkish" onClick={() => show('updated7', 'updated')}>{recent.updated} updated</button>}
          {f.changed && <button className="linkish" onClick={() => show('', 'val')}>Show all</button>}
        </div>
      )}
      <div className="tbl-wrap" style={{ marginBottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottom: 'none' }}>
        <div className="tbl-bar">
          <input id="cq" className="tbl-search" type="search" placeholder="Search company, CEO or investor" value={f.q} onChange={e => set('q')(e.target.value)} />
          <Select id="csec" value={f.sector} onChange={set('sector')} options={uniq(companies.map(c => c.sector))} all="All sectors" />
          <Select id="cfoc" value={f.focus} onChange={set('focus')} options={uniq(companies.flatMap(c => c.focus_tags))} all="All focus tags" />
          <Select id="cst" value={f.status} onChange={set('status')} options={['Private', 'Public', 'Acquired', 'Shut down']} all="Any status" />
          <Select id="cgp" value={f.gp} onChange={set('gp')} all="Any tracked manager"
            options={managers.filter(m => !m.is_stub).map(m => [m.id, m.name] as [string, string]).sort((a, b) => a[1].localeCompare(b[1]))} />
          <Select id="cmin" value={f.minv} onChange={set('minv')} options={VAL_OPTS} all="Any valuation" />
          <Select id="cchg" value={f.changed} onChange={set('changed')} options={CHANGED_OPTS} all="Any time" />
          <select id="csort" className="tbl-sel" aria-label="Sort companies" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            {SORT_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="chk"><input id="cw" type="checkbox" checked={f.w} onChange={e => set('w')(e.target.checked)} /> Watchlist only</label>
          <label className="chk" title="Pre-2010 holdings long since listed or sold (Apple, Amazon, Alphabet…)">
            <input id="cl" type="checkbox" checked={f.legacy} onChange={e => set('legacy')(e.target.checked)} /> Include legacy exits
          </label>
          <button className="btn" onClick={exportCsv}>Export CSV</button>
          <AddButton kind="company" />
          <ProfilesBulkButton kind="company" />
          <span className="tbl-ct">{rows.length} companies · {money(total)}</span>
        </div>
      </div>
      <DataTable key={sortBy} rows={rows} cols={companyCols()} rowKey={c => c.id} onRowClick={c => go(`co-${c.id}`)}
        initialSort={{ key: SORT_KEYS[sortBy] ? sortBy : 'val', dir: sortBy === 'name' ? 1 : -1 }} />
    </>
  )
}
