// One comment experience for the whole palace (ZURIEL 24.12.2026, 337): the room, the bar's contextual actions, and the absence of old-system remnants.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ACTION_IDS, COMMENT_PLACES, CANONICAL_OWNER, commentContextActions, placeKind } from "../src/lib/community/commentContextActions2029.js";
import { placeSubject } from "../src/lib/community/communityDiscussion2029.js";

// Bundles the real room (no network, no router), as the other mounted-markup tests do, renders it and removes the bundle.
const outfile = resolve(`.test-unified-comments-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../src/components/community2029/UnifiedCommentRoom2029.jsx", import.meta.url).pathname], bundle: true, format: "esm", platform: "node", outfile,
  external: ["react", "react-dom"], loader: { ".css": "empty" }, jsx: "automatic", logLevel: "silent", define: { "import.meta.env": "{}" } });
const { default: UnifiedCommentRoom2029 } = await import(pathToFileURL(outfile).href);
rmSync(outfile, { force: true });

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const room = (props = {}) => renderToStaticMarkup(React.createElement(UnifiedCommentRoom2029, { place: { type: "post", id: "5147" }, rows: [], ...props }));

test("every kind of place gets the same four actions, once each, in the bar's fixed order, each naming its canonical owner", () => {
  for (const type of COMMENT_PLACES) {
    const subject = type === "journey" ? { type, id: "mashiach-358#st-358-sefer" } : { type, id: type === "number" ? "358" : type === "post" ? "5147" : "x" };
    const a = commentContextActions(subject);
    assert.deepEqual(a.map(x => x.id), [...ACTION_IDS], type);
    assert.equal(new Set(a.map(x => x.id)).size, a.length, "no duplicated action in " + type);
    for (const x of a) { assert.ok(x.label && x.shortLabel && x.icon, type + x.id); assert.equal(x.owner, CANONICAL_OWNER[x.id]); }
  }
  assert.deepEqual(commentContextActions({ type: "life", id: "1" }), [], "an unknown place offers nothing");
  assert.deepEqual(commentContextActions(null), []);
});

test("«continue» speaks the place's own next step; a station is told apart from a journey; saved changes only the save label", () => {
  assert.equal(placeKind("journey", "a"), "journey");
  assert.equal(placeKind("journey", "a#st-1"), "station");
  const label = (subject, state) => commentContextActions(subject, state).find(x => x.id === "continue").label;
  assert.equal(label({ type: "journey", id: "a" }), "לתחנה הראשונה");
  assert.equal(label({ type: "journey", id: "a#st-1" }), "לתחנה הבאה");
  assert.equal(label({ type: "number", id: "358" }), "לספרים");
  const s = commentContextActions({ type: "post", id: "5147" }, { saved: true }).find(x => x.id === "save");
  assert.equal(s.label, "נשמר");
  assert.deepEqual(commentContextActions({ type: "post", id: "5147" }, { canContinue: false }).map(x => x.id), ["comment", "save", "share"]);
});

test("a place is recognised by the same rules as the discussion model", () => {
  assert.ok(placeSubject("post", "5147") && placeSubject("journey", "a#st-1") && placeSubject("book", "ahavat-torah"));
  assert.equal(placeSubject("journey", "a#b#c"), null);
});

test("the room is the chat's flat rows: one list, replies under a thin line, ONE composer, no second «write a comment» button", () => {
  const rows = [{ id: "a", author: "נועה", text: "שלום", at: new Date().toISOString(), likes: 2 }, { id: "b", parentId: "a", author: "אורי", text: "היי", at: new Date().toISOString() }];
  const html = room({ rows, onSend() {}, onLike() {} });
  assert.equal((html.match(/<form/g) || []).length, 1);
  assert.equal((html.match(/<textarea/g) || []).length, 1);
  assert.doesNotMatch(html, /רשום תגובה|כתוב תגובה|r29-btn is-quiet/);
  assert.match(html, /ucr-replies/);
  assert.match(html, /aria-pressed="false"/);
});

test("honest states: closed place says so, guest is offered login (read and like stay open), empty room invites, demo is marked", () => {
  assert.match(room({ rows: [] }), /הכתיבה במקום הזה עדיין לא נפתחה/);
  assert.match(room({ guest: true, rows: [], loginHref: "/login?x=1" }), /התחברות כדי להגיב/);
  assert.doesNotMatch(room({ guest: true, rows: [], onSend() {} }), /<textarea/);
  assert.match(room({ rows: [], onSend() {} }), /עדיין אין תגובות/);
  assert.match(room({ rows: [], onSend() {}, demo: true }), /נתוני הדגמה/);
});

test("one identity and an exact link: a comment written elsewhere carries «נכתב ב…», never the owner's name", () => {
  const from = { id: "post", label: "פוסט «x»", href: "?view=comments&step=post#ucr-a" };
  const html = room({ place: { type: "community", id: "community" }, rows: [{ id: "a", author: "נועה", text: "שלום", from }] });
  assert.match(html, /<a class="ucr-from" href="\?view=comments&amp;step=post#ucr-a">נכתב בפוסט «x»<\/a>/);
  const owner = room({ rows: [{ id: "o", author: "צוריאל", text: "x" }] });
  assert.doesNotMatch(owner, /צוריאל/);
  assert.match(owner, /מערכת כי לה׳ המלוכה/);
});

test("no old-system remnants in the room or the review: semantic tokens only, no panel, no coloured edge, no heavy box, the Royal button family", () => {
  for (const file of ["src/components/community2029/unifiedCommentRoom2029.css", "src/components/community2029/commentsJourneyReview2029.css"]) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, file + ": a literal colour");
    assert.doesNotMatch(css, /border-inline-start:\s*[3-9]px/, file + ": a thick coloured edge");
    assert.doesNotMatch(css, /box-shadow/, file + ": a shadow");
    for (const m of css.matchAll(/border-radius:\s*(\d+)px/g)) assert.ok(Number(m[1]) <= 10 || m[0].includes("50%"), file + ": heavy radius " + m[0]);
    assert.doesNotMatch(css, /\.ucr\s*\{[^}]*(background|border):/, file + ": the room is not a panel");
  }
  const jsx = read("src/components/community2029/UnifiedCommentRoom2029.jsx");
  assert.match(jsx, /className="r29-btn is-primary"/);
  assert.doesNotMatch(jsx, /<button[^>]*style=/);
});

test("the review is review-only, lazy, and takes the bar through the shell context (no frame module imported by a lazy chunk)", () => {
  const page = read("src/pages/Community2029Page.jsx");
  assert.match(page, /CommentsJourneyReview = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only" \? React\.lazy/);
  const review = read("src/components/community2029/CommentsJourneyReview2029.jsx");
  assert.match(review, /registerToolDock/);
  assert.doesNotMatch(review, /from "\.\.\/experience2029\/SystemToolDock2029\.jsx"/);
  assert.doesNotMatch(review, /supabase|addContribution|fetch\(/, "demonstration data only: nothing is read or written");
  assert.match(read("src/components/experience2029/SystemFrame2029.jsx"), /registerToolDock,\n  \}\), \[/);
});
