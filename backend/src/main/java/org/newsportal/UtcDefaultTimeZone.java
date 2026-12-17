package org.newsportal;

import java.util.TimeZone;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * Runs the JVM in UTC, before any database connection is made.
 *
 * The PostgreSQL driver sends the JVM's default zone ID to the server, and a
 * server whose tzdata lacks legacy aliases rejects some of them (Windows in
 * India reports "Asia/Calcutta"; the postgres:17 Docker image accepts only
 * "Asia/Kolkata"). All stored times are instants, so UTC changes nothing for
 * data; scheduled jobs name their zone explicitly ({@code newsportal.time-zone}).
 * Registered in META-INF/spring.factories so it also applies to tests.
 */
public class UtcDefaultTimeZone implements EnvironmentPostProcessor {

	@Override
	public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
		TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
	}

}
