import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { ArticleSummary } from '../api/types'
import { ArticleCard } from '../components/ArticleCard'
import { I18nProvider, useI18n } from '../i18n/I18nProvider'
import { mockFetch, renderAt } from '../test/render'
import { LatestPage } from './LatestPage'

function story(overrides: Partial<ArticleSummary> = {}): ArticleSummary {
  return {
    id: 1,
    title: 'Monsoon reaches the coast',
    excerpt: 'Rain arrives early this year.',
    publisher: { code: 'pub', name: 'Example News', homepageUrl: 'https://pub.example' },
    sourceUrl: 'https://pub.example/1',
    language: 'en',
    direction: 'ltr',
    publishedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    publisherUpdatedAt: null,
    ingestedAt: new Date().toISOString(),
    categories: ['environment'],
    ...overrides,
  }
}

function ShowLang() {
  return <p>lang={useI18n().lang}</p>
}

describe('home and cards', () => {
  it('start in English whatever the browser language', () => {
    localStorage.clear()
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language')
    Object.defineProperty(navigator, 'language', { value: 'hi-IN', configurable: true })
    try {
      render(
        <I18nProvider>
          <ShowLang />
        </I18nProvider>,
      )
      expect(screen.getByText('lang=en')).toBeInTheDocument()
    } finally {
      if (original) Object.defineProperty(navigator, 'language', original)
    }
  })

  it('show news in the interface language first, with a choice of others', async () => {
    const calls = mockFetch({
      '/api/v1/auth/me': { status: 401, body: {} },
      '/api/v1/publishers': { body: [] },
      '/api/v1/articles': { body: { items: [story()], nextCursor: null } },
    })
    renderAt(<LatestPage />)
    expect(await screen.findByRole('heading', { name: 'Top stories' })).toBeInTheDocument()
    expect(calls.some((c) => c.url === '/api/v1/articles?lang=en')).toBe(true)
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'All languages' }))
    expect(calls.some((c) => c.url === '/api/v1/articles?lang=all' || c.url === '/api/v1/articles')).toBe(true)
  })

  it('lay out the front page with a lead story and a Latest rail', async () => {
    const items = Array.from({ length: 12 }, (_, i) => story({ id: i + 1, title: `Story ${i + 1}` }))
    mockFetch({
      '/api/v1/auth/me': { status: 401, body: {} },
      '/api/v1/publishers': { body: [] },
      '/api/v1/categories': { body: [] },
      '/api/v1/articles': { body: { items, nextCursor: null } },
    })
    renderAt(<LatestPage />)
    const lead = await screen.findByRole('heading', { level: 2, name: 'Story 1' })
    expect(lead.closest('.card')).toHaveClass('card-lead')
    const rail = screen.getByRole('complementary', { name: 'Latest' })
    expect(rail.querySelectorAll('li')).toHaveLength(6)
    expect(screen.getByRole('region', { name: 'More stories' })).toHaveTextContent('Story 12')
  })

  it('explain an empty topic and offer all languages', async () => {
    const calls = mockFetch({
      '/api/v1/auth/me': { status: 401, body: {} },
      '/api/v1/publishers': { body: [] },
      '/api/v1/articles': { body: { items: [], nextCursor: null } },
    })
    renderAt(<LatestPage />, { path: '/?category=education&lang=hi' })
    expect(await screen.findByText('No Education stories in हिन्दी yet.')).toBeInTheDocument()
    const status = screen.getByRole('status')
    await userEvent.click(within(status).getByRole('button', { name: 'All languages' }))
    expect(calls.some((c) => c.url === '/api/v1/articles?category=education')).toBe(true)
  })

  it('show the publisher from the URL in the filter once publishers load', async () => {
    mockFetch({
      '/api/v1/auth/me': { status: 401, body: {} },
      '/api/v1/publishers': { body: [{ code: 'un-news-en', name: 'UN News', homepageUrl: 'https://news.un.org' }] },
      '/api/v1/articles': { body: { items: [story()], nextCursor: null } },
    })
    renderAt(<LatestPage />, { path: '/?source=un-news-en' })
    await screen.findByRole('option', { name: 'UN News' })
    expect(screen.getByLabelText('Publisher')).toHaveValue('un-news-en')
  })

  it('show the publisher image only when the API sends one, and label other languages', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <I18nProvider initial="en">
          <ArticleCard article={story({ imageUrl: 'https://cdn.example.org/a.jpg' })} />
        </I18nProvider>
      </MemoryRouter>,
    )
    const img = container.querySelector('img')
    expect(img?.getAttribute('src')).toBe('https://cdn.example.org/a.jpg')
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(screen.getByText('Environment')).toBeInTheDocument()
    expect(screen.getByText(/^2 (hr\.?|hours) ago$/)).toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <I18nProvider initial="en">
          <ArticleCard article={story({ language: 'ur', direction: 'rtl', title: 'خبر' })} />
        </I18nProvider>
      </MemoryRouter>,
    )
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('اردو')).toHaveAttribute('lang', 'ur')
  })

  it('show the labelled ingestion time instead of a future publication time', () => {
    const ingestedAt = new Date(Date.now() - 3 * 3600_000).toISOString()
    const { container } = render(
      <MemoryRouter>
        <I18nProvider>
          <ArticleCard
            article={story({ publishedAt: new Date(Date.now() + 8 * 86400_000).toISOString(), ingestedAt })}
          />
        </I18nProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText(/^Added to News Portal 3 (hr\.?|hours) ago$/)).toBeInTheDocument()
    expect(container.querySelector('time')?.getAttribute('datetime')).toBe(ingestedAt)
  })
})
