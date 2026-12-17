import { query } from '../api/client'
import { useArticlePages } from '../hooks/useArticlePages'
import { useCategories } from '../hooks/useCategories'
import { useI18n } from '../i18n/I18nProvider'
import { ArticleCard } from './ArticleCard'
import { SectionHead } from './FrontPage'

const PER_TOPIC = 4

interface Props {
  /** News language for the API, or null for all languages. */
  language: string | null
  /** The page's own `lang` URL parameter, kept on "See all" links. */
  langParam: string | null
  /** Stories already shown above, not repeated here. */
  exclude: ReadonlySet<number>
}

/**
 * One block per topic on the front page, each with its newest stories and a
 * link to the full section. Topics with no stories in this language are left out.
 */
export function TopicBlocks({ language, langParam, exclude }: Props) {
  const categories = useCategories()
  if (categories.length === 0) return null
  return (
    <div className="topic-grid">
      {categories.map((c) => (
        <TopicBlock key={c} category={c} language={language} langParam={langParam} exclude={exclude} />
      ))}
    </div>
  )
}

function TopicBlock({ category, language, langParam, exclude }: Props & { category: string }) {
  const { categoryName } = useI18n()
  // A few extra, so stories already shown above can be skipped.
  const list = useArticlePages('/articles' + query({ category, lang: language, size: PER_TOPIC + 4 }))
  const items = list.items.filter((a) => !exclude.has(a.id)).slice(0, PER_TOPIC)
  if (items.length === 0) return null

  const [first, ...more] = items
  return (
    <section className="topic-block" aria-label={categoryName(category)}>
      <SectionHead title={categoryName(category)} to={'/' + query({ category, lang: langParam })} />
      <ArticleCard article={first} variant="secondary" />
      {more.length > 0 && (
        <ul className="headline-list">
          {more.map((a) => (
            <li key={a.id}>
              <ArticleCard article={a} variant="headline" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
