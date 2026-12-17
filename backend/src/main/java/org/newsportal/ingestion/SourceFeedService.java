package org.newsportal.ingestion;

import java.time.Clock;
import java.util.NoSuchElementException;

import org.newsportal.source.NewsSource;
import org.newsportal.source.NewsSourceRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Feed connector configuration (FR-008, FR-009). Callers must be authorized source managers. */
@Service
@Transactional
public class SourceFeedService {

	static final int MIN_INTERVAL = 5;

	static final int MAX_INTERVAL = 1440;

	private final SourceFeedRepository feeds;

	private final NewsSourceRepository sources;

	private final Clock clock;

	private final JdbcTemplate jdbc;

	public SourceFeedService(SourceFeedRepository feeds, NewsSourceRepository sources, Clock clock,
			JdbcTemplate jdbc) {
		this.feeds = feeds;
		this.sources = sources;
		this.clock = clock;
		this.jdbc = jdbc;
	}

	public SourceFeed addFeed(Long sourceId, String feedUrl, int refreshIntervalMinutes) {
		if (feedUrl == null || UrlCanonicalizer.canonicalize(feedUrl).isEmpty()) {
			throw new IllegalArgumentException("feedUrl must be an absolute http(s) URL");
		}
		checkInterval(refreshIntervalMinutes);
		NewsSource source = sources.findById(sourceId)
			.orElseThrow(() -> new NoSuchElementException("news source " + sourceId + " not found"));
		return feeds.save(new SourceFeed(source, feedUrl.strip(), refreshIntervalMinutes, clock.instant()));
	}

	public SourceFeed update(Long feedId, Boolean enabled, Integer refreshIntervalMinutes) {
		SourceFeed feed = find(feedId);
		if (enabled != null) {
			feed.setEnabled(enabled);
		}
		if (refreshIntervalMinutes != null) {
			checkInterval(refreshIntervalMinutes);
			feed.changeRefreshInterval(refreshIntervalMinutes);
		}
		return feed;
	}

	/**
	 * Sets the category given to every article from this feed (FR-027), for feeds about one subject.
	 * A blank code clears it. Applies from the feed's next fetch.
	 */
	public SourceFeed setDefaultCategory(Long feedId, String categoryCode) {
		SourceFeed feed = find(feedId);
		String code = (categoryCode == null || categoryCode.isBlank()) ? null : categoryCode.strip();
		if (code != null && jdbc.queryForObject("SELECT count(*) FROM category WHERE code = ? AND active",
				Integer.class, code) == 0) {
			throw new IllegalArgumentException("unknown category: " + code);
		}
		feed.setDefaultCategory(code);
		return feed;
	}

	/**
	 * Makes the publisher's enabled feeds due now. Called when it becomes ACTIVE, so its first fetch
	 * does not wait out the interval set by runs that were blocked while it was under review.
	 */
	public int fetchSoon(Long sourceId) {
		return feeds.makeDueNow(sourceId, clock.instant());
	}

	public SourceFeed setEnabled(Long feedId, boolean enabled) {
		return update(feedId, enabled, null);
	}

	@Transactional(readOnly = true)
	public SourceFeed find(Long feedId) {
		return feeds.findById(feedId).orElseThrow(() -> new NoSuchElementException("feed " + feedId + " not found"));
	}

	private static void checkInterval(int minutes) {
		if (minutes < MIN_INTERVAL || minutes > MAX_INTERVAL) {
			throw new IllegalArgumentException(
					"refreshIntervalMinutes must be between " + MIN_INTERVAL + " and " + MAX_INTERVAL);
		}
	}

}
