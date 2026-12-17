package org.newsportal.ingestion;

import java.sql.Array;
import java.util.List;
import java.util.Locale;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Maps publisher categories to app categories using category_mapping rules
 * (FR-027), and adds the feed's default category when the feed has one (most
 * feeds send no categories of their own). Manual assignments are left alone;
 * articles with neither stay uncategorized.
 */
@Component
public class CategoryAssigner {

	private final JdbcTemplate jdbc;

	public CategoryAssigner(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** Must run inside the caller's transaction. */
	public void assign(Long articleId, Long sourceId, List<String> publisherCategories) {
		assign(articleId, sourceId, publisherCategories, null);
	}

	/**
	 * Must run inside the caller's transaction.
	 * @param feedCategory category code from the feed's configuration, or null
	 */
	public void assign(Long articleId, Long sourceId, List<String> publisherCategories, String feedCategory) {
		jdbc.update("DELETE FROM article_category WHERE article_id = ? AND assigned_by = 'PUBLISHER_MAPPING'",
				articleId);
		if (feedCategory != null) {
			jdbc.update("""
					INSERT INTO article_category (article_id, category_id, assigned_by)
					SELECT ?, id, 'FEED_DEFAULT' FROM category WHERE code = ?
					ON CONFLICT (article_id, category_id) DO NOTHING
					""", articleId, feedCategory);
		}
		if (publisherCategories.isEmpty()) {
			return;
		}
		String[] labels = publisherCategories.stream()
			.map(c -> c.strip().toLowerCase(Locale.ROOT))
			.distinct()
			.toArray(String[]::new);
		jdbc.update(con -> {
			var ps = con.prepareStatement("""
					INSERT INTO article_category (article_id, category_id, assigned_by)
					SELECT DISTINCT ?, m.category_id, 'PUBLISHER_MAPPING'
					FROM category_mapping m
					WHERE (m.source_id IS NULL OR m.source_id = ?) AND m.publisher_category = ANY (?)
					ON CONFLICT (article_id, category_id) DO NOTHING
					""");
			Array array = con.createArrayOf("text", labels);
			ps.setLong(1, articleId);
			ps.setLong(2, sourceId);
			ps.setArray(3, array);
			return ps;
		});
	}

}
