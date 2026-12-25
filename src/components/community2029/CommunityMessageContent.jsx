import React, { useEffect, useState } from "react";
import ExternalVideoFacade2029 from "../experience2029/ExternalVideoFacade2029.jsx";
import { messageLinkPreviews, splitMessageLinks } from "../../lib/community/messageLinks.js";
import { MESSAGE_FORMAT_PREFIX, parseMessageFormatting } from "../../lib/community/messageFormatting.js";
import { whatsappRuns } from "../../lib/community/whatsappFormatting2029.js";
import { use2029Palette } from "../../lib/palette2029.js";
import { fetchLinkPreview } from "../../lib/community/linkPreviewClient.js";
import { splitMessageNumbers } from "../../lib/community/messageNumbers.js";
import { numberPageHref } from "../../lib/research/numberPageAddress.js";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";

// Generic external link: the plain card (host + address) is always there; Open Graph title/description/image replace it only
// when the preview service answered. No request happens while the feature flag is off.
function GenericLinkCard({ link, draft = false }) {
  const [preview, setPreview] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    // A draft is not posted yet: the preview service only answers for addresses already posted in a public message, so a draft keeps
    // the plain card and asks nothing (no request per typed letter either).
    if (draft) return undefined;
    let alive = true;
    fetchLinkPreview(link.href).then((value) => { if (alive) setPreview(value); });
    return () => { alive = false; };
  }, [link.href, draft]);
  if (!preview) return <a className="sod29-community-link-card" href={link.href} target="_blank" rel="noopener noreferrer"><strong dir="ltr">{link.host}</strong><span dir="ltr">{link.href}</span><small>פתיחת הקישור ↗</small></a>;
  return <a className="sod29-community-link-card has-og" data-link-preview="og" href={link.href} target="_blank" rel="noopener noreferrer">
    {preview.image && !imageFailed ? <img className="sod29-community-link-og-image" src={preview.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} /> : null}
    <span className="sod29-community-link-og-copy">
      <small dir="auto">{preview.siteName || link.host}</small>
      {preview.title ? <strong dir="auto">{preview.title}</strong> : null}
      {preview.description ? <span dir="auto">{preview.description}</span> : null}
    </span>
  </a>;
}

function LinkPreview({ link, draft = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  if (link.kind === "video") return <div className="sod29-community-video-card">{videoFailed ? <p>לא ניתן לנגן את הקובץ בדפדפן הזה. אפשר לפתוח את הסרטון בקישור.</p> : <video controls playsInline preload="metadata" src={link.href} aria-label="סרטון שצורף להודעה" onError={() => setVideoFailed(true)} />}<a href={link.href} target="_blank" rel="noopener noreferrer">פתיחת הסרטון המצורף ↗</a></div>;
  if (link.kind === "image") return <a className="sod29-community-attachment-image" href={link.href} target="_blank" rel="noopener noreferrer" aria-label="פתיחת התמונה המצורפת">{imageFailed ? <span role="status">התמונה לא נטענה. אפשר לפתוח אותה בקישור ↗</span> : <img src={link.href} alt="תמונה שצורפה להודעה" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />}</a>;
  if (link.kind === "file") return <a className="sod29-community-link-card" href={link.href} target="_blank" rel="noopener noreferrer"><strong>📎 קובץ {link.extension}</strong><small>פתיחת הקובץ המצורף ↗</small></a>;
  if (link.kind === "link") return <GenericLinkCard link={link} draft={draft} />;
  return <ExternalVideoFacade2029 link={link} className="sod29-community-video-card" />;
}

// A number written in the message opens the existing Number capability in place (the same opener the Post page uses), so the reader
// keeps their place in the thread. Without that opener, or with a modified click, the plain /number/<n> address works as a link.
export function MessageNumber({ value, children }) {
  const shell = use2029Shell();
  const href = numberPageHref(value);
  return <a className="sod29-community-number" href={href} data-community-number={value} onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof shell?.openNumber !== "function") return;
    event.preventDefault();
    shell.openNumber({ id: String(value), type: "number", label: String(value), href });
  }}>{children}</a>;
}

const PREVIEW_TAG = { bold: "strong", italic: "em", strike: "s" };
// The collapsed preview of a long message shows its emphasis; its numbers are links too, so a long gematria post is readable before it is opened.
export function MessageNumbersText({ text }) {
  return <>{whatsappRuns(text).map((run, at) => <React.Fragment key={at}>{run.marks.reduceRight((inner, mark) => React.createElement(PREVIEW_TAG[mark], null, inner),
    <>{splitMessageNumbers(run.text).map((piece, index) => piece.number == null ? <React.Fragment key={index}>{piece.text}</React.Fragment> : <MessageNumber key={index} value={piece.number}>{piece.text}</MessageNumber>)}</>)}</React.Fragment>)}</>;
}

export default function CommunityMessageContent({ text, previewsOnly = false, bodyRef, skipImages = false }) {
  const palette = use2029Palette();
  const nodes = parseMessageFormatting(text);
  // A plain message (written here or copied from WhatsApp) shows its *emphasis* instead of the asterisks; the composer's own format keeps every character.
  const plain = !String(text ?? "").startsWith(MESSAGE_FORMAT_PREFIX);
  const previewParts = [];
  // Keep a styled URL inside ONE LTR anchor, including when a selection marks
  // only part of it. Splitting it into RTL siblings reverses URL fragments.
  const renderInline = (runs, key) => {
    const parts = splitMessageLinks(runs.map(run => run.text).join(""));
    previewParts.push(...parts);
    let runIndex = 0, runOffset = 0;
    const take = length => {
      const pieces = [];
      while (length > 0 && runIndex < runs.length) {
        const run = runs[runIndex], size = Math.min(length, run.text.length - runOffset);
        let piece = run.text.slice(runOffset, runOffset + size);
        for (const mark of [...run.marks].reverse()) piece = mark === "bold" ? <strong>{piece}</strong> : mark === "underline" ? <u>{piece}</u> : mark === "italic" ? <em>{piece}</em> : mark === "strike" ? <s>{piece}</s> : <span className={`sod29-community-text-${mark}`}>{piece}</span>;
        pieces.push(<React.Fragment key={`${runIndex}:${runOffset}`}>{piece}</React.Fragment>);
        length -= size; runOffset += size;
        if (runOffset === run.text.length) { runIndex++; runOffset = 0; }
      }
      return pieces;
    };
    return parts.map((part, index) => {
      // Each piece consumes its own slice of the styled runs, so bold/colour/underline stay exactly where the writer put them.
      if (!part.link) return <React.Fragment key={`${key}:${index}`}>{(previewsOnly ? [{ text: part.text }] : splitMessageNumbers(part.text)).map((piece, pieceIndex) => {
        const pieceContent = take(piece.text.length);
        return piece.number == null ? <React.Fragment key={pieceIndex}>{pieceContent}</React.Fragment> : <MessageNumber key={pieceIndex} value={piece.number}>{pieceContent}</MessageNumber>;
      })}</React.Fragment>;
      const content = take(part.text.length);
      const label = { image: "פתיחת התמונה המצורפת", video: "פתיחת הסרטון המצורף", file: `פתיחת קובץ ${part.link.extension}` }[part.link.kind];
      return <a key={`${key}:${index}`} dir={label ? "auto" : "ltr"} href={part.link.href} target="_blank" rel="noopener noreferrer">{label || content}</a>;
    });
  };
  const renderBlocks = (nodes, inherited = [], path = "body") => {
    const output = []; let runs = [];
    const flush = () => { if (runs.length) { output.push(...renderInline(runs, `${path}:${output.length}`)); runs = []; } };
    const visit = (node, marks) => {
      if (node.type === "text") { if (plain) runs.push(...whatsappRuns(node.text)); else if (node.text) runs.push({ text: node.text, marks }); return; }
      if (node.type === "quote") { flush(); output.push(<blockquote key={`${path}:quote:${output.length}`}>{renderBlocks(node.children, marks, `${path}:quote:${output.length}`)}</blockquote>); return; }
      for (const child of node.children) visit(child, [...marks, node.type]);
    };
    for (const node of nodes) visit(node, inherited);
    flush(); return output;
  };
  const content = renderBlocks(nodes);
  // skipImages: the message row shows its attached pictures itself (CommunityMessageImages2029), also while the text is collapsed.
  const links = messageLinkPreviews(previewParts).filter(link => !(skipImages && link.kind === "image"));
  return <>
    {!previewsOnly ? <div ref={bodyRef} className="sod29-community-body" style={{ "--community-text-gold": palette.warmAccent, "--community-text-blue": palette.accentText }}>{content}</div> : null}
    {links.length ? <div className="sod29-community-link-previews" aria-label="תצוגה מקדימה לקישורים">{links.map((link) => <LinkPreview key={link.key} link={link} draft={previewsOnly} />)}</div> : null}
  </>;
}
