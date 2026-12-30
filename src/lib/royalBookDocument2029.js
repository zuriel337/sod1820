// The server document of the royal books: the library, the entrance of Ahavat Torah, its research rooms and each of its parts. Title, description,
// share image, structured data and first words come from the same registries that the pages read (ahavatParts2029.js, royalLibrary2029.js).
// Every other address of a book (a page, a unit, a search) returns null and keeps the reader's own document.
import { AHAVAT_BOOK_METADATA, AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_METADATA, AHAVAT_PART_GROUPS, AHAVAT_PARTS, ahavatPart, ahavatPartHref, ahavatPartMetadata, ahavatPartTitle, isPortion } from "../data/ahavatParts2029.js";
import { BOOK_ACCEPTANCE } from "../data/bookAcceptance2029.js";
import { bookDoor, isBookEntrance } from "../data/bookIntake.js";
import { getAllBookReaderManifests } from "../data/bookReader2029.js";
import { LIBRARY_METADATA } from "../data/royalLibrary2029.js";
import { SITE_NAME } from "./seo.js";

const AUTHOR = "ר׳ פנחס זלמן הורוויץ";
const book = site => ({ "@type": "Book", "@id": `${site}${AHAVAT_BOOK_PATH}`, name: "אהבת תורה", url: `${site}${AHAVAT_BOOK_PATH}`, inLanguage: "he", numberOfPages: 99, datePublished: "1905", author: { "@type": "Person", name: AUTHOR } });
const trail = (site, steps) => ({ "@type": "BreadcrumbList", itemListElement: steps.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: site + path })) });

export async function royalBookDocument2029(path, search = "", site = "") {
  const shelves = getAllBookReaderManifests(), image = site + AHAVAT_BOOK_METADATA.image, home = [[SITE_NAME, "/"], ["היכל הספרים", LIBRARY_METADATA.path]];
  if (path === LIBRARY_METADATA.path) {
    if (new URLSearchParams(search).has("q")) return null;
    return { ...LIBRARY_METADATA, image: site + LIBRARY_METADATA.image, words: { kind: "library", ...LIBRARY_METADATA, sections: [{ title: "הספרים", items: shelves.map(item => ({ title: item.title, detail: item.author, href: bookDoor(item.slug, BOOK_ACCEPTANCE[item.slug]?.open) })) }] },
      ld: [{ "@type": "CollectionPage", "@id": site + LIBRARY_METADATA.path, url: site + LIBRARY_METADATA.path, name: "היכל הספרים", description: LIBRARY_METADATA.description, inLanguage: "he-IL", hasPart: [book(site)] }, trail(site, home)] };
  }
  if (path === AHAVAT_BOOK_PATH) {
    if (!isBookEntrance(search)) return null;
    return { ...AHAVAT_BOOK_METADATA, image, words: { kind: "book", title: "אהבת תורה", description: AHAVAT_BOOK_METADATA.description,
      sections: AHAVAT_PART_GROUPS.map(group => ({ title: group.title, items: AHAVAT_PARTS.filter(part => part.group === group.id).map(part => ({ title: ahavatPartTitle(part), detail: isPortion(part) ? "" : part.line, href: ahavatPartHref(part.id) })) })) },
      ld: [{ ...book(site), description: AHAVAT_BOOK_METADATA.description, image: [image] }, trail(site, [...home, ["אהבת תורה", AHAVAT_BOOK_PATH]])] };
  }
  if (path === AHAVAT_MUSEUM_METADATA.path) return { ...AHAVAT_MUSEUM_METADATA, image, words: { kind: "book-rooms", ...AHAVAT_MUSEUM_METADATA, sections: [{ title: "אהבת תורה", items: [{ title: "לעמוד הספר", href: AHAVAT_BOOK_PATH }, { title: "היכל הספרים", href: LIBRARY_METADATA.path }] }] }, ld: null };
  const id = path.startsWith(`${AHAVAT_BOOK_PATH}/`) ? path.slice(AHAVAT_BOOK_PATH.length + 1) : null, part = id && ahavatPart(id);
  if (!id) return null;
  if (!part) return { missing: true, title: "החלק הזה אינו בספר", description: "הכתובת אינה מובילה לחלק של אהבת תורה.", path: AHAVAT_BOOK_PATH, image, words: null, ld: null };
  const { AHAVAT_PART_WORDS } = await import("../data/ahavatPartsWords2029.js"), passages = AHAVAT_PART_WORDS[id], meta = ahavatPartMetadata(part, passages.map(([, name]) => name)), at = AHAVAT_PARTS.indexOf(part);
  return { ...meta, image, words: { kind: "book-part", title: `${ahavatPartTitle(part)} · אהבת תורה`, description: ahavatPartMetadata(part).description, previousHref: AHAVAT_PARTS[at - 1] && ahavatPartHref(AHAVAT_PARTS[at - 1].id), nextHref: AHAVAT_PARTS[at + 1] && ahavatPartHref(AHAVAT_PARTS[at + 1].id), passages },
    ld: [{ "@type": "Chapter", "@id": site + meta.path, url: site + meta.path, name: ahavatPartTitle(part), description: meta.description, inLanguage: "he", position: at + 1, pageStart: part.from, pageEnd: part.to, isPartOf: book(site) }, trail(site, [...home, ["אהבת תורה", AHAVAT_BOOK_PATH], [ahavatPartTitle(part), meta.path]])] };
}
