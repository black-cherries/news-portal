package org.newsportal.ingestion;

import java.lang.Character.UnicodeScript;
import java.util.EnumMap;
import java.util.Map;

/**
 * Picks an entry's language. Some feeds declare the wrong language (a
 * WordPress default of "en-US" on an Urdu site, for example), which would
 * list their stories under the wrong language. A declared language whose
 * script does not match the headline is ignored in favour of the
 * publisher's configured language.
 */
final class LanguageCheck {

	private static final Map<String, UnicodeScript> SCRIPTS = Map.of("en", UnicodeScript.LATIN, "hi",
			UnicodeScript.DEVANAGARI, "ur", UnicodeScript.ARABIC, "ar", UnicodeScript.ARABIC);

	private LanguageCheck() {
	}

	static String languageFor(String declared, String sourceLanguage, String title) {
		if (declared == null) {
			return sourceLanguage;
		}
		if (declared.equals(sourceLanguage)) {
			return declared;
		}
		UnicodeScript expected = SCRIPTS.get(declared);
		UnicodeScript actual = dominantScript(title);
		return (expected == null || actual == null || expected == actual) ? declared : sourceLanguage;
	}

	/** The script of most letters in {@code text}, or null when it has none. */
	static UnicodeScript dominantScript(String text) {
		Map<UnicodeScript, Integer> counts = new EnumMap<>(UnicodeScript.class);
		text.codePoints()
			.filter(Character::isLetter)
			.forEach(cp -> counts.merge(UnicodeScript.of(cp), 1, Integer::sum));
		return counts.entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey).orElse(null);
	}

}
