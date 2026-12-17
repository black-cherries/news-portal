package org.newsportal.ops;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;

class PgToolsTest {

	private final PgTools.Target local = PgTools.Target.of("jdbc:postgresql://127.0.0.1:5432/newsportal_dev",
			"newsportal_dev", "s3cret-password");

	@Test
	void localToolsRunFromTheBinFolder() {
		List<String> command = new PgTools("").command("pg_dump", local, List.of("--format=custom"));

		assertThat(command.getFirst()).startsWith("pg_dump");
		assertThat(command).contains("--host=127.0.0.1", "--format=custom");
	}

	@Test
	void dockerModeMountsTheBackupFolderAndReachesTheHostDatabase() {
		Path dir = Path.of("target", "pgtools-test").toAbsolutePath().normalize();
		PgTools tools = new PgTools("", "postgres:17", dir);

		List<String> command = tools.command("pg_dump", local,
				List.of("--format=custom", "--file=" + dir.resolve("nightly.dump.partial")));

		assertThat(command).startsWith("docker", "run", "--rm", "-e", "PGPASSWORD", "-e", "PGCONNECT_TIMEOUT", "-v",
				dir + ":/backups", "postgres:17", "pg_dump");
		assertThat(command).contains("--host=host.docker.internal", "--port=5432", "--file=/backups/nightly.dump.partial")
			.doesNotContain("--host=127.0.0.1");
		// PGPASSWORD is forwarded by name from the environment, never written on the command line.
		assertThat(String.join(" ", command)).doesNotContain("s3cret-password");
	}

	@Test
	void dockerModeRewritesBarePathArguments() {
		Path dir = Path.of("target", "pgtools-test").toAbsolutePath().normalize();
		List<String> command = new PgTools("", "postgres:17", dir).command("pg_restore", null,
				List.of("--list", dir.resolve("a.dump").toString()));

		assertThat(command).endsWith("--list", "/backups/a.dump");
	}

}
