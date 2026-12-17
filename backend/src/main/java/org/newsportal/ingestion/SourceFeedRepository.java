package org.newsportal.ingestion;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface SourceFeedRepository extends JpaRepository<SourceFeed, Long> {

	@Query("select f.id from SourceFeed f where f.enabled = true and f.nextRunAt <= :now order by f.nextRunAt")
	List<Long> findDueFeedIds(Instant now);

	List<SourceFeed> findBySourceIdOrderByIdAsc(Long sourceId);

	/** Bulk update, so a scheduler run in flight cannot fail the caller with a version conflict. */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update SourceFeed f set f.nextRunAt = :now where f.source.id = :sourceId and f.enabled = true and f.nextRunAt > :now")
	int makeDueNow(Long sourceId, Instant now);

}
