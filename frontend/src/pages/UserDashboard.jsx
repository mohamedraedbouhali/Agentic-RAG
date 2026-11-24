import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { api } from '../services/api.js'
import AppShell from '../components/AppShell.jsx'
import { LogoMark } from '../components/Logo.jsx'
import {
  AlertIcon,
  ChevronDownIcon,
  ClipboardCheckIcon,
  CloseIcon,
  DatabaseIcon,
  FileIcon,
  FilterIcon,
  GridIcon,
  LayersIcon,
  PlusIcon,
  SendIcon,
  SpinnerIcon,
  UserIcon,
} from '../components/Icons.jsx'
import s from './UserDashboard.module.css'

const FILTER_GROUPS = [
  { key: 'domain', label: 'Domaine' },
  { key: 'country', label: 'Pays' },
  { key: 'region', label: 'Région' },
  { key: 'donor', label: 'Bailleur' },
  { key: 'year', label: 'Année' },
]

const EMPTY_FILTERS = { domain: [], country: [], region: [], donor: [], year: [], only_tdr: false }

const SUGGESTIONS = [
  'Quels sont les livrables attendus ?',
  'Quel est le profil du consultant recherché ?',
  'Quelle est la durée de la mission ?',
  "Quels sont les critères d'évaluation des offres ?",
]

const pct = (score) => `${Math.min(100, Math.round((score || 0) * 100))}%`
const known = (v) => v && v !== 'Inconnu'

export default function UserDashboard() {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOptions, setFilterOptions] = useState({})
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [status, setStatus] = useState(null)

  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    api.getHistory().then(setMessages).catch(() => {}).finally(() => setHistoryLoading(false))
    api.getFilters().then(setFilterOptions).catch(() => {})
    api.getStatus().then(setStatus).catch(() => setStatus({ error: true }))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const autoResize = () => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }

  const resetInput = () => {
    setQuery('')
    if (inputRef.current) inputRef.current.style.height = 'auto'
  }

  const send = useCallback(
    async (text) => {
      const q = (text ?? query).trim()
      if (!q || sending) return
      const history = messages.map((m) => ({ role: m.role, content: m.content }))
      setMessages((prev) => [...prev, { role: 'user', content: q }])
      resetInput()
      setSending(true)
      setError('')
      try {
        const res = await api.search(q, history, filters)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.answer || '',
            sources: res.sources || [],
            similar_missions: res.similar_missions || [],
            chunks: res.chunks || [],
          },
        ])
      } catch (err) {
        setError(err.message || 'Erreur lors de la recherche.')
      } finally {
        setSending(false)
        inputRef.current?.focus()
      }
    },
    [query, sending, messages, filters],
  )

  async function newConversation() {
    setMessages([])
    setError('')
    resetInput()
    inputRef.current?.focus()
    try {
      await api.clearHistory()
    } catch {
      /* history is cleared locally either way */
    }
  }

  const toggleValue = (key, value) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }))

  const activeCount = FILTER_GROUPS.reduce((n, g) => n + filters[g.key].length, 0) + (filters.only_tdr ? 1 : 0)
  const isEmpty = messages.length === 0 && !sending && !error && !historyLoading

  const sidebar = (
    <>
      <button className={s.newChatBtn} onClick={newConversation}>
        <PlusIcon size={15} /> Nouvelle conversation
      </button>

      <IndexStatus status={status} />

      <section className={s.filters}>
        <div className={s.filtersHead}>
          <span className={s.sectionLabel}>
            <FilterIcon size={12} /> Filtres
            {activeCount > 0 && <span className={s.countBadge}>{activeCount}</span>}
          </span>
          {activeCount > 0 && (
            <button className={s.clearLink} onClick={() => setFilters(EMPTY_FILTERS)}>
              Effacer
            </button>
          )}
        </div>

        <label className={s.switchRow}>
          <span>
            <span className={s.switchTitle}>TdR uniquement</span>
            <span className={s.switchHint}>Exclure les documents non-TdR</span>
          </span>
          <input
            type="checkbox"
            className={s.switchInput}
            checked={filters.only_tdr}
            onChange={(e) => setFilters((f) => ({ ...f, only_tdr: e.target.checked }))}
          />
          <span className={s.switch} aria-hidden="true" />
        </label>

        {FILTER_GROUPS.filter((g) => filterOptions[g.key]?.length > 0).map((g) => (
          <FilterGroup
            key={g.key}
            label={g.label}
            values={filterOptions[g.key]}
            selected={filters[g.key]}
            onToggle={(v) => toggleValue(g.key, v)}
          />
        ))}
      </section>
    </>
  )

  return (
    <AppShell
      sidebar={sidebar}
      title="Recherche TdR"
      subtitle="Recherche & analyse des appels d'offres"
      topbarRight={
        activeCount > 0 && (
          <span className={s.activePill}>
            <FilterIcon size={12} /> {activeCount} filtre{activeCount > 1 ? 's' : ''}
            <button onClick={() => setFilters(EMPTY_FILTERS)} aria-label="Effacer les filtres">
              <CloseIcon size={12} />
            </button>
          </span>
        )
      }
    >
      <div className={s.chatArea}>
        <div className={s.chatInner}>
          {historyLoading && (
            <div className={s.historyLoading}>
              <SpinnerIcon size={16} /> Chargement de l&apos;historique…
            </div>
          )}

          {isEmpty && (
            <div className={s.empty}>
              <div className={s.emptyMark}>
                <span className={s.emptyHalo} />
                <LogoMark size={72} />
              </div>
              <p className={s.emptyOverline}>AgenDA · Agentic Document Analysis</p>
              <h2 className={s.emptyTitle}>Interrogez vos documents TdR</h2>
              <p className={s.emptyText}>
                Posez une question en langage naturel. AgenDA retrouve les passages pertinents et génère une réponse
                fondée sur vos documents, avec la source et la page citées.
              </p>
              <div className={s.suggestions}>
                {SUGGESTIONS.map((q) => (
                  <button key={q} className={s.suggestion} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) =>
            msg.role === 'user' ? (
              <div key={i} className={s.userTurn}>
                <div className={s.userBubble}>{msg.content}</div>
              </div>
            ) : (
              <AssistantTurn key={i} msg={msg} />
            ),
          )}

          {sending && (
            <div className={s.assistantTurn}>
              <span className={s.assistantAvatar}>
                <LogoMark size={30} />
              </span>
              <div className={s.thinking}>
                <span className={s.typing}>
                  <span />
                  <span />
                  <span />
                </span>
                Recherche dans les documents…
              </div>
            </div>
          )}

          {error && !sending && (
            <div className={s.errorBanner}>
              <AlertIcon size={18} />
              <div>
                <strong>Erreur</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className={s.inputBar}>
        <form
          className={s.composer}
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
        >
          <textarea
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              autoResize()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="Posez une question sur les TdR…"
            className={s.textarea}
            rows={1}
            autoFocus
          />
          {query && (
            <button type="button" className={s.clearBtn} onClick={resetInput} aria-label="Effacer">
              <CloseIcon size={14} />
            </button>
          )}
          <button type="submit" className={s.sendBtn} disabled={sending || !query.trim()} aria-label="Envoyer">
            {sending ? <SpinnerIcon size={16} /> : <SendIcon size={17} />}
          </button>
        </form>
        <p className={s.inputHint}>Entrée pour envoyer · Maj+Entrée pour une nouvelle ligne</p>
      </div>
    </AppShell>
  )
}

/* ------------------------------------------------------------------ */

function IndexStatus({ status }) {
  if (!status) return null
  const ready = status.ready
  return (
    <div className={`${s.status} ${status.error ? s.statusWarn : ready ? s.statusOk : s.statusWarn}`}>
      <DatabaseIcon size={14} />
      <span>
        {status.error
          ? 'Index injoignable'
          : ready
            ? `${status.indexed_chunks.toLocaleString('fr-FR')} chunks indexés`
            : 'Index vide — lancez main.py'}
      </span>
      <span className={s.statusDot} />
    </div>
  )
}

function FilterGroup({ label, values, selected, onToggle }) {
  const [open, setOpen] = useState(selected.length > 0)
  return (
    <div className={s.group}>
      <button className={s.groupHead} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>{label}</span>
        <span className={s.groupMeta}>
          {selected.length > 0 && <span className={s.groupCount}>{selected.length}</span>}
          <ChevronDownIcon size={12} open={open} />
        </span>
      </button>
      {open && (
        <div className={s.chips}>
          {values.map((v) => (
            <button
              key={v}
              className={`${s.chip} ${selected.includes(v) ? s.chipActive : ''}`}
              onClick={() => onToggle(v)}
              aria-pressed={selected.includes(v)}
            >
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function TdrBadge({ isTdr, label, confidence }) {
  const tone = !isTdr ? s.tdrNo : label === 'TDR possible' ? s.tdrMaybe : s.tdrYes
  return (
    <span className={`${s.tdrBadge} ${tone}`} title={label}>
      {isTdr ? `TdR${confidence ? ` · ${pct(confidence)}` : ''}` : 'Non-TdR'}
    </span>
  )
}

function Tags({ item }) {
  return (
    <div className={s.tags}>
      {known(item.domain) && <span className={`${s.tag} ${s.tagDomain}`}>{item.domain}</span>}
      {known(item.country) && <span className={`${s.tag} ${s.tagCountry}`}>{item.country}</span>}
      {known(item.donor) && <span className={`${s.tag} ${s.tagDonor}`}>{item.donor}</span>}
      {known(item.year) && <span className={`${s.tag} ${s.tagYear}`}>{item.year}</span>}
    </div>
  )
}

function AssistantTurn({ msg }) {
  const [openSources, setOpenSources] = useState(false)
  const [openChunks, setOpenChunks] = useState(false)
  const sources = msg.sources || []
  const chunks = msg.chunks || []
  const similar = msg.similar_missions || []

  return (
    <div className={s.assistantTurn}>
      <span className={s.assistantAvatar}>
        <LogoMark size={30} />
      </span>
      <div className={s.assistantBody}>
        <div className={s.answerCard}>
          <div className={s.answer}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
          </div>
        </div>

        {(sources.length > 0 || chunks.length > 0) && (
          <div className={s.toggles}>
            {sources.length > 0 && (
              <button className={`${s.toggle} ${openSources ? s.toggleOn : ''}`} onClick={() => setOpenSources((o) => !o)}>
                <FileIcon size={13} />
                {openSources ? 'Masquer les sources' : `${sources.length} source${sources.length > 1 ? 's' : ''}`}
                <ChevronDownIcon size={11} open={openSources} />
              </button>
            )}
            {chunks.length > 0 && (
              <button className={`${s.toggle} ${openChunks ? s.toggleOn : ''}`} onClick={() => setOpenChunks((o) => !o)}>
                <LayersIcon size={13} />
                {openChunks ? 'Masquer les chunks' : `${chunks.length} chunk${chunks.length > 1 ? 's' : ''} utilisés`}
                <ChevronDownIcon size={11} open={openChunks} />
              </button>
            )}
          </div>
        )}

        {openSources && (
          <div className={s.sourceList}>
            {sources.map((src, j) => (
              <article key={j} className={s.sourceCard}>
                <div className={s.sourceTop}>
                  <span className={s.sourceFile}>
                    <FileIcon size={13} /> {src.filename}
                  </span>
                  <span className={s.sourceMeta}>
                    <TdrBadge isTdr={src.is_tdr} label={src.tdr_label} confidence={src.tdr_confidence} />
                    <span className={s.score}>{pct(src.score)}</span>
                    <span className={s.page}>Page {src.page}</span>
                  </span>
                </div>
                <Tags item={src} />
                {src.excerpt && <p className={s.excerpt}>{src.excerpt}</p>}
                {src.profiles?.length > 0 && (
                  <div className={s.sourceSection}>
                    <span className={s.sourceSectionLabel}>
                      <UserIcon size={12} /> Profils exigés
                    </span>
                    <ul>
                      {src.profiles.map((p, k) => (
                        <li key={k}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {src.competencies?.length > 0 && (
                  <div className={s.sourceSection}>
                    <span className={s.sourceSectionLabel}>
                      <ClipboardCheckIcon size={12} /> Compétences exigées
                    </span>
                    <ul>
                      {src.competencies.map((c, k) => (
                        <li key={k}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {openChunks && (
          <div className={s.chunkList}>
            {chunks.map((c, j) => (
              <article key={j} className={s.chunkCard}>
                <div className={s.chunkHead}>
                  <span className={s.chunkIndex}>#{j + 1}</span>
                  <span className={s.chunkSource}>{c.source}</span>
                  <span className={s.chunkPage}>p.{c.page}</span>
                  <span className={s.score}>{pct(c.score)}</span>
                </div>
                <p className={s.chunkText}>{c.text}</p>
              </article>
            ))}
          </div>
        )}

        {similar.length > 0 && (
          <div className={s.similar}>
            <span className={s.similarLabel}>
              <GridIcon size={12} /> Missions similaires
            </span>
            <div className={s.similarGrid}>
              {similar.map((m, j) => (
                <div key={j} className={s.similarCard}>
                  <div className={s.similarTop}>
                    <span className={s.similarFile}>{m.filename}</span>
                    <TdrBadge isTdr={m.is_tdr} label={m.tdr_label} />
                  </div>
                  <Tags item={m} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
