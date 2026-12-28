// The researcher's hall: six design directions, and the seventh that joins the firmament with the river (337, 25.12.2026). Open on the World preview branch only; a release keeps it closed,
// and then neither the directions nor their styles are part of any page. Decoration only: every address, reader and permission stays the page's own.
export const RESEARCHER_HALLS_REVIEW = false;
export const HALL_DIRECTIONS = Object.freeze([
  ["7", "הרקיע והנהר", "המספרים ככוכבים, והפס שלהם יורד והופך לנהר הימים."],
  ["1", "שעון השמים", "כל ימי המחקר על טבעת אחת. מסובבים, והיום נפתח."],
  ["2", "נהר האור", "החומר זורם מהיום אל המקורות, בלי מסגרות."],
  ["3", "שדרת השערים", "גוללים פנימה, שער אחר שער."],
  ["4", "לב הספיר", "אבן אחת, פאה לכל מספר מרכזי."],
  ["5", "הרקיע", "המספרים ככוכבים, והקשרים הרשומים ביניהם."],
  ["6", "המגילה", "המילים עצמן הן האמנות."],
]);
export const hallOf = (params) => RESEARCHER_HALLS_REVIEW && HALL_DIRECTIONS.some(([key]) => key === params.get("hall")) ? params.get("hall") : null;
