package org.newsportal.ingestion;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LanguageCheckTest {

	@Test
	void wrongDeclaredLanguageFallsBackToThePublishersLanguage() {
		// An Urdu site whose feed says en-US.
		assertThat(LanguageCheck.languageFor("en", "ur", "کراچی میں بارش")).isEqualTo("ur");
		assertThat(LanguageCheck.languageFor("en", "hi", "दिल्ली में बारिश")).isEqualTo("hi");
	}

	@Test
	void declaredLanguageIsKeptWhenItsScriptMatches() {
		// An Arabic publisher's English feed.
		assertThat(LanguageCheck.languageFor("en", "ar", "Rain in Riyadh")).isEqualTo("en");
		assertThat(LanguageCheck.languageFor("ar", "ur", "أمطار في الرياض")).isEqualTo("ar");
		assertThat(LanguageCheck.languageFor(null, "hi", "Anything")).isEqualTo("hi");
		// Digits and punctuation alone say nothing about the language.
		assertThat(LanguageCheck.languageFor("en", "ur", "2026: 10-0")).isEqualTo("en");
	}

}
