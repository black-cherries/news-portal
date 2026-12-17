import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { ArticleSummary } from '../api/types'
import { errorKey } from '../hooks/useArticlePages'
import { useI18n } from '../i18n/I18nProvider'
import { ArticleCard } from './ArticleCard'
import { FRONT_TOP, SECONDARY, UNDER_LEAD } from './frontLayout'
import { plausiblePublishedAt } from './publishedTime'

interface Props {
  items: ArticleSummary[]
  loading: boolean
  error: unknown
  hasMore: boolean
  onLoadMore: () => void
  /** Shown instead of the page when there are no stories. */
  empty: ReactNode
  /** A topic page: the topic label above each story is left out. */
  inTopic?: boolean
  /** Sections between the top stories and "More stories" (e.g. topic blocks). */
  children?: ReactNode
}

/**
 * Newspaper-style front: the lead story, two beside it and a "Latest" rail,
 * then any sections passed as children, then the rest as a grid. Works
 * without images, since most publishers have not granted the IMAGE use.
 */
export function FrontPage({ items, loading, error, hasMore, onLoadMore, empty, inTopic, children }: Props) {
  const { t } = useI18n()
  const railId = useId()

  if (!loading && !error && items.length === 0) return <>{empty}</>

  const [lead, ...others] = items
  const underLead = others.slice(0, UNDER_LEAD)
  const secondary = others.slice(UNDER_LEAD, UNDER_LEAD + SECONDARY)
  const rail = others.slice(UNDER_LEAD + SECONDARY, FRONT_TOP - 1)
  const rest = others.slice(FRONT_TOP - 1)

  return (
    <section aria-busy={loading} className={`article-list front${inTopic ? ' in-topic' : ''}`}>
      {error ? (
        <p role="alert" className="error">
          {t(errorKey(error))}
        </p>
      ) : null}

      {lead && (
        <div className="front-top">
          <div className="front-lead">
            <ArticleCard article={lead} variant="lead" />
            {underLead.length > 0 && (
              <ul className="headline-list">
                {underLead.map((a) => (
                  <li key={a.id}>
                    <ArticleCard article={a} variant="headline" />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {secondary.length > 0 && (
            <div className="front-secondary">
              {secondary.map((a) => (
                <ArticleCard key={a.id} article={a} variant="secondary" />
              ))}
            </div>
          )}
          {rail.length > 0 && (
            <aside className="latest-rail" aria-labelledby={railId}>
              <h2 id={railId} className="rail-title">
                <span className="live-dot" aria-hidden="true" />
                {t('feed.latestRail')}
              </h2>
              <ol>
                {rail.map((a) => (
                  <RailItem key={a.id} article={a} />
                ))}
              </ol>
            </aside>
          )}
        </div>
      )}

      {children}

      {rest.length > 0 && (
        <section className="front-section" aria-label={t('feed.moreStories')}>
          <SectionHead title={t('feed.moreStories')} />
          <ul className="card-grid">
            {rest.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {loading && (
        <p role="status" className="loading">
          {t('common.loading')}
        </p>
      )}
      {hasMore && !loading && (
        <div className="load-more">
          <button type="button" className="secondary" onClick={onLoadMore}>
            {t('common.loadMore')}
          </button>
        </div>
      )}
    </section>
  )
}

function RailItem({ article }: { article: ArticleSummary }) {
  const { formatRelative, formatDateTime } = useI18n()
  const when = plausiblePublishedAt(article.publishedAt, article.ingestedAt) ?? article.ingestedAt
  return (
    <li>
      <time dateTime={when} title={formatDateTime(when)}>
        {formatRelative(when)}
      </time>
      <Link to={`/articles/${article.id}`} lang={article.language} dir={article.direction}>
        {article.title}
      </Link>
      <span className="rail-publisher">{article.publisher.name}</span>
    </li>
  )
}

/** Section heading with a rule above it and an optional "See all" link. */
export function SectionHead({ title, to }: { title: string; to?: string }) {
  const { t } = useI18n()
  return (
    <div className="section-head">
      <h2>{to ? <Link to={to}>{title}</Link> : title}</h2>
      {to && (
        <Link to={to} className="see-all">
          {t('feed.seeAll')}
          <span className="visually-hidden">: {title}</span>
          <span aria-hidden="true"> ›</span>
        </Link>
      )}
    </div>
  )
}
