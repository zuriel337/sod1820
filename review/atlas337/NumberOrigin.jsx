import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ContentCardDate from '../../src/components/research/ContentCardDate2029.jsx';
import { getPublicResearchClient } from '../../src/lib/research/researchViewMode.js';
import { numberPageHref } from '../../src/lib/research/numberPageAddress.js';
import { publicPostHref } from '../../src/lib/publicPostUrls.js';
import { publicPostOnlyFilter } from '../../src/lib/research/publicPostBoundary.js';
import './numberOrigin.css';

const peerFields = 'id,type,label,is_active,slug:metadata->>slug,refs:metadata->source_refs,artist:metadata->>artist_identity_key';
const edgeFields = `id,created_at,relation_type,expression:metadata->>expression,method:metadata->>method_key,via:metadata->>via,tag:metadata->>tag,mechanism:metadata->>source,first:nodes!edges_from_node_fkey(${peerFields}),last:nodes!edges_to_node_fkey(${peerFields})`;
const WINDOW = 12;

function publicMusicHref(refs) {
  if (!Array.isArray(refs)) return null;
  return refs.find(ref => typeof ref === 'string' && ref.startsWith('https://music.apple.com/')) || null;
}

async function readOrigin(value, signal) {
  const client = getPublicResearchClient();
  const nodeResult = await client.from('nodes').select('id,created_at,description').eq('type', 'number')
    .eq('is_active', true).eq('label', value).limit(1).maybeSingle().abortSignal(signal);
  if (nodeResult.error) throw nodeResult.error;
  const node = nodeResult.data;
  if (!node) return null;
  const edgeResult = await client.from('edges').select(edgeFields)
    .or(`from_node.eq.${node.id},to_node.eq.${node.id}`)
    .order('created_at', { ascending: true }).order('id').limit(WINDOW).abortSignal(signal);
  if (edgeResult.error) throw edgeResult.error;
  const edges = await Promise.all((edgeResult.data || []).map(async edge => {
    const peer = edge.first?.id === node.id ? edge.last : edge.first;
    if (!peer?.is_active) return null;
    if (peer.type === 'post' && peer.slug) {
      const { data } = await client.from('posts').select('id,slug,wp_id,title,author,source')
        .eq('slug', peer.slug).or(publicPostOnlyFilter()).limit(1).maybeSingle().abortSignal(signal);
      return data ? { ...edge, label: data.title, href: publicPostHref(data), author: data.author, authorRole: 'מחבר הפרסום' } : null;
    }
    if (peer.type === 'convergence' && peer.slug) {
      const { data } = await client.from('topic_cards_public').select('slug,title,created_by')
        .eq('slug', peer.slug).limit(1).maybeSingle().abortSignal(signal);
      return data ? { ...edge, label: data.title, href: `/topic/${encodeURIComponent(data.slug)}`, author: data.created_by, authorRole: 'יוצר כרטיס הנושא' } : null;
    }
    if (peer.type === 'number') return { ...edge, label: `המספר ${peer.label}`, href: numberPageHref(peer.label) };
    if (peer.type === 'entity' && edge.expression && edge.method) {
      let author = null;
      if (peer.artist) {
        const { data } = await client.from('nodes').select('label').eq('is_active', true)
          .eq('identity_key', peer.artist).limit(1).maybeSingle().abortSignal(signal);
        author = data?.label || null;
      }
      return { ...edge, label: peer.label, external: publicMusicHref(peer.refs), author, authorRole: 'האמן' };
    }
    return null;
  }));
  return { at: node.created_at, description:node.description, edges: edges.filter(Boolean), bounded: (edgeResult.data || []).length === WINDOW };
}

function mechanismLabel(edge, value) {
  if (edge.method && edge.expression) return `״${edge.expression}״ בשיטת ${edge.method} = ${value}`;
  if (edge.via === 'post_tags' && edge.tag) return `חיבור דרך תגית המספר ${edge.tag} בפרסום`;
  if (edge.relation_type === 'contains') return 'המספר מופיע בכרטיס הנושא';
  if (edge.relation_type === 'scale_x10') return 'קשר מתועד של כפולה פי עשרה';
  return 'קשר רשום בעץ';
}

export default function NumberOrigin({ value, initiallyOpen = false }) {
  const [opened, setOpened] = useState(initiallyOpen);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const key = String(value);
  useEffect(() => {
    if (!opened || !/^\d+$/.test(key)) return;
    const controller = new AbortController();
    readOrigin(key, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [opened, key, attempt]);
  if (!/^\d+$/.test(key)) return null;
  const current = result?.key === key ? result : null;
  return <details className="atlas-number-origin" open={opened} onToggle={event => setOpened(event.currentTarget.open)}>
    <summary>איך המספר הגיע לעץ?</summary>
    {opened && (!current ? <p role="status">קוראים את התיעוד בעץ…</p> : current.error ? <p role="status">
      התיעוד לא נטען כרגע. <button type="button" className="sod29-action" onClick={() => { setResult(null); setAttempt(count => count + 1); }}>ניסיון נוסף</button>
    </p> : !current.data ? <p>לא נמצא צומת פעיל למספר הזה.</p> : <>
      <ContentCardDate label="נוסף לעץ" value={current.data.at}/>
      {current.data.description && <p>{current.data.description}</p>}
      <p>מי הוסיף לעץ? שם המוסיף אינו מופיע ברשומת המספר.</p>
      {current.data.edges.length > 0 ? <ul>{current.data.edges.map(edge => <li key={edge.id}>
        <strong>{mechanismLabel(edge, key)}</strong>
        <span>{edge.href ? <Link to={edge.href}>{edge.label} ←</Link> : edge.label}
          {edge.author && ` · ${edge.authorRole} ${edge.author}`}
        </span>
        {edge.external && <a href={edge.external} target="_blank" rel="noreferrer">קטלוג המקור ↗</a>}
        <ContentCardDate label="מועד רישום הקשר" value={edge.created_at}/>
      </li>)}</ul> : <p>לא נמצא בחלון הקריאה קשר ציבורי שמסביר את ההוספה.</p>}
      {current.data.bounded && <small>מוצגים קשרים מתוך 12 הרישומים הראשונים.</small>}
    </>)}
  </details>;
}
