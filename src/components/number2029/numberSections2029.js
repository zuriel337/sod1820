// The lower half of the number page shows one tab at a time. Every section stays in the document, so whoever
// scrolls to a section by its id first asks for its tab here.
export const NUMBER_SECTION_EVENT = "sod29:number-section";

export const NUMBER_SECTION_TABS = Object.freeze([
  ["core", "עיקר", ["number-essential", "number-about"]],
  ["worlds", "עולמות", ["number-worlds-live"]],
  ["links", "קשרים", ["number-connections-live", "number-people"]],
  ["math", "מתמטיקה", ["number-math", "number-fibonacci"]],
  ["phrases", "ביטויים", ["number-expressions"]],
  ["sources", "מקורות", ["number-verses", "number-content-live", "number-timeline-live"]],
  ["next", "המשך", ["number-journey-gate", "number-research-gate"]],
]);

export const numberSectionTab = (id) => NUMBER_SECTION_TABS.find(([, , ids]) => ids.includes(id))?.[0] || null;

export function revealNumberSection(id) {
  if (numberSectionTab(id)) window.dispatchEvent(new CustomEvent(NUMBER_SECTION_EVENT, { detail: id }));
}
