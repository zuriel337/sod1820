// Verses for every captured value, read once with the site's public reader.
import verses from '../verses.json';
export const DEFAULT_VERSE_GEMATRIA_LIMIT = 30;
export const fetchVersesByGematria = async value => verses[value] || { value, error: true };
