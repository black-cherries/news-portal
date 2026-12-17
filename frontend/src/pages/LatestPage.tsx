import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, query } from '../api/client'
import type { Publisher } from '../api/types'
import { ArticleList } from '../components/ArticleList'
import { FrontPage } from '../components/FrontPage'
import { FRONT_TOP } from '../components/frontLayout'
import { Icon } from '../components/Icon'
import { TopicBlocks } from '../components/TopicBlocks'
import { useArticlePages } from '../hooks/useArticlePages'
import { useI18n } from '../i18n/I18nProvider'
import { LANGUAGES, LANGUAGE_NAMES, isLang } from '../i18n/messages'

const ALL = 'all'

/**
 * Home: top stories, a topic (from the section bar) or search results
 * (FR-023, FR-028, FR-031). News starts in the interface language, English
 * by default; chips switch to another language or all of them. Filters live
 * in the URL.
 */
export function LatestPage() {
  const { t, lang, categoryName, formatLongDate } = useI18n()
  const [params, setParams] = useSearchParams()
  const [publishers, setPublishers] = useState<Publisher[]>([])
  const ids = { source: useId(), from: useId(), to: useId() }
  const [today] = useState(() => new Date())

  useEffect(() => {
    api.get<Publisher[]>('/publishers').then(setPublishers, () => {})
  }, [])

  const langParam = params.get('lang')
  const newsLanguage = langParam ?? lang
  const apiLanguage = newsLanguage === ALL ? null : newsLanguage
  const q = params.get('q')
  const category = params.get('category')
  const path = useMemo(
    () =>
      '/articles' +
      query({
        q,
        lang: apiLanguage,
        category,
        source: params.get('source'),
        from: params.get('from'),
        to: params.get('to'),
      }),
    [params, q, category, apiLanguage],
  )
  const list = useArticlePages(path)
  const shownAbove = useMemo(() => new Set(list.items.slice(0, FRONT_TOP).map((a) => a.id)), [list.items])

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  const chooseLanguage = (value: string) => update({ lang: value === lang ? null : value })

  const applyFilters = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const value = (key: string) => String(form.get(key) ?? '').trim() || null
    update({ source: value('source'), from: value('from'), to: value('to') })
  }

  const filtersActive = Boolean(params.get('source') || params.get('from') || params.get('to'))
  const title = q ? t('feed.resultsFor', { q }) : category ? categoryName(category) : t('nav.topStories')
  const languageName = isLang(newsLanguage) ? LANGUAGE_NAMES[newsLanguage] : t('feed.allLanguages')

  const empty = (
    <div className="empty-state" role="status">
      <span className="empty-icon" aria-hidden="true">
        <Icon name="search" size={28} />
      </span>
      <h2>{t('feed.emptyTitle')}</h2>
      <p>
        {category && !q
          ? t('feed.emptyCategory', { category: categoryName(category), language: languageName })
          : t('feed.noResults')}
      </p>
      <p className="hint">{t('feed.emptyHint')}</p>
      <div className="actions">
        {newsLanguage !== ALL && (
          <button type="button" onClick={() => chooseLanguage(ALL)}>
            {t('feed.allLanguages')}
          </button>
        )}
        <Link to="/" className="button-link secondary">
          {t('nav.topStories')}
        </Link>
      </div>
    </div>
  )

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          {!q && <p className="eyebrow">{formatLongDate(today)}</p>}
          <h1>{title}</h1>
        </div>
        <div className="page-controls">
          <div className="segmented" role="group" aria-label={t('feed.newsIn')}>
            {LANGUAGES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={newsLanguage === l}
                lang={l}
                onClick={() => chooseLanguage(l)}
              >
                {LANGUAGE_NAMES[l]}
              </button>
            ))}
            <button type="button" aria-pressed={newsLanguage === ALL} onClick={() => chooseLanguage(ALL)}>
              {t('feed.allLanguages')}
            </button>
          </div>
        </div>
      </div>

      <details className="filter-panel" open={filtersActive || undefined}>
        <summary>
          <Icon name="filter" size={16} /> {t('filters.more')}
        </summary>
        {/* Remount when the URL changes or the publishers arrive, so defaultValue picks the
            URL's publisher even when the page loads before its option exists. */}
        <form className="filters" onSubmit={applyFilters} key={`${params.toString()}|${publishers.length}`}>
          <div className="field">
            <label htmlFor={ids.source}>{t('filters.publisher')}</label>
            <select id={ids.source} name="source" defaultValue={params.get('source') ?? ''}>
              <option value="">{t('filters.any')}</option>
              {publishers.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={ids.from}>{t('filters.from')}</label>
            <input id={ids.from} name="from" type="date" defaultValue={params.get('from') ?? ''} />
          </div>
          <div className="field">
            <label htmlFor={ids.to}>{t('filters.to')}</label>
            <input id={ids.to} name="to" type="date" defaultValue={params.get('to') ?? ''} />
          </div>
          <div className="actions">
            <button type="submit">{t('common.apply')}</button>
            {params.toString() && (
              <button type="button" className="secondary" onClick={() => setParams(new URLSearchParams())}>
                {t('filters.reset')}
              </button>
            )}
          </div>
        </form>
      </details>

      {q ? (
        <ArticleList
          items={list.items}
          loading={list.loading}
          error={list.error}
          hasMore={list.nextCursor !== null}
          onLoadMore={() => void list.loadMore()}
          empty={empty}
        />
      ) : (
        <FrontPage
          items={list.items}
          loading={list.loading}
          error={list.error}
          hasMore={list.nextCursor !== null}
          onLoadMore={() => void list.loadMore()}
          empty={empty}
          inTopic={Boolean(category)}
        >
          {!category && !filtersActive && list.items.length > 0 && (
            <TopicBlocks language={apiLanguage} langParam={langParam} exclude={shownAbove} />
          )}
        </FrontPage>
      )}
    </>
  )
}
