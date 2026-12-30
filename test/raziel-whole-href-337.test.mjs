// A station link reaches Raziel whole or not at all, never as a prefix of itself (journal 1db7b115 item 6).
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRazielSurfaceContext } from "../src/lib/research/razielSurfaceContext.js";
import { createRazielRequestContextSnapshot, buildRazielSessionRequest } from "../src/lib/research/razielSessionRequest2029.js";
import { continuationHrefFromSurface } from "../supabase/functions/_shared/waRazielRender.ts";

const ofLength = (length, tail) => `/number/3570?cut=${"a".repeat(length - "/number/3570?cut=".length - tail.length)}${tail}`;

function send(href) {
  const context = { subject: { type: "number", id: "3570", label: "3570", href }, returnTo: { label: "חזרה", href } };
  const contextSnapshot = createRazielRequestContextSnapshot(context);
  const request = buildRazielSessionRequest({ question: "מה רואים כאן?", contextSnapshot });
  return { context, contextSnapshot, semantic: request.surfaceSemantic };
}

test("a short link passes exactly", () => {
  for (const href of ["/number/3570?cut=49.0#station", ofLength(300, "49.0")]) {
    const { context, contextSnapshot, semantic } = send(href);
    assert.equal(buildRazielSurfaceContext(context).subjectHref, href);
    assert.equal(buildRazielSurfaceContext(context).navigation.returnTo.href, href);
    assert.equal(contextSnapshot.subjectHref, href);
    assert.equal(semantic.context.subjectHref, href);
    assert.equal(semantic.context.navigation.returnTo.href, href);
    assert.equal(continuationHrefFromSurface(semantic), href);
  }
});

test("long links that differ only at the end never become one link: they are left out", () => {
  for (const href of [ofLength(301, "49.0"), ofLength(367, "49.0"), ofLength(367, "49.1")]) {
    const { context, contextSnapshot, semantic } = send(href);
    const surface = buildRazielSurfaceContext(context);
    assert.equal(surface.subjectHref, undefined);
    assert.equal(surface.navigation.returnTo.href, undefined);
    assert.equal(surface.navigation.returnTo.label, "חזרה");
    assert.equal(contextSnapshot.subjectHref, null);
    assert.equal(semantic.context.subjectHref, undefined);
    assert.equal(semantic.context.navigation.returnTo.href, undefined);
    assert.equal(continuationHrefFromSurface(semantic), null);
  }
});

test("a link that cleaning would rewrite is left out rather than altered", () => {
  for (const href of ["/post/a  b", "/post/<b>x</b>", "/post/a\nb"]) {
    const { context, contextSnapshot } = send(href);
    assert.equal(buildRazielSurfaceContext(context).subjectHref, undefined);
    assert.equal(contextSnapshot.subjectHref, null);
  }
});
