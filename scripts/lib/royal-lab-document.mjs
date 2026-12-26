import { createHash } from 'node:crypto';
import { GEM } from '../../src/lib/gematriaCore.js';
import { METHODS, methodLabel } from '../../src/lib/gematria.js';

// ONE ENGINE IN THE LABORATORIES TOO (ZURIEL 26.12.2026, foundation י4). The owner document was written before אטב״ח of Rabbenu Hananel became the one active method, and it still
// counted by the retired table (משיח 202; the calculator and the number page say 352). The document itself is kept as it is; what ships takes the table, the name and the
// version from the site's own engine. Every place is counted: a document that changes stops the build here instead of shipping two answers to one word.
const RETIRED = 'אטבח', ACTIVE = 'אטבח_רבנו_חנאל';
const escaped = word => [...word].map(c => (c > '\x7f' ? '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') : c)).join('');
const plain = text => text.replace(/\\u([0-9A-Fa-f]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16))).replace(/\\xB7/g, '·');
function swap(text, what, count, put) {
  let seen = 0;
  const next = text.replace(what, (...found) => { seen += 1; return put(...found); });
  if (seen !== count) throw new Error(`royal_lab_engine_${seen}_of_${count}: ${what}`);
  return next;
}
export function oneEngine(source) {
  const values = METHODS.find(method => method.key === ACTIVE).map, letterOf = Object.fromEntries('אבגדהוזחטיכלמנסעפצקרשת'.split('').map(letter => [GEM[letter], letter]));
  const to = letter => letterOf[values[letter]], name = `(?:${RETIRED}|${escaped(RETIRED).replaceAll('\\', '\\\\')})`;
  let text = source;
  // The table every space of the document counts by, and the three copies that name the letter each letter turns into.
  text = swap(text, /\{ch:"([^"]+)",([^{}]*?)atb:\d+,dest:"[^"]+"\}/g, 27, (_, ch, rest) => `{ch:"${ch}",${rest}atb:${values[plain(ch)]},dest:"${to(plain(ch))}"}`);
  text = swap(text, new RegExp(`=\\{(?:א|${escaped('א').replaceAll('\\', '\\\\')}):"(?:ט|${escaped('ט').replaceAll('\\', '\\\\')})",[^{}]*\\}`, 'gi'), 3, () => `={${Object.keys(values).map(letter => `${letter}:"${to(letter)}"`).join(',')}}`);
  // The registry: the active row takes the name, the version and the function of today; the retired one is off.
  text = swap(text, new RegExp(`\\{k:"${name}",l:"${name}",a:!0,e:!0,s:!1,v:1,([^{}]*?)fn:"fn_atbach"\\}`, 'gi'), 1, (_, rest) => `{k:"${ACTIVE}",l:"${methodLabel(ACTIVE)}",a:!0,e:!0,s:!1,v:2,${rest}fn:"fn_atbach_rabenu_hananel"}`);
  text = swap(text, new RegExp(`\\{k:"${name}_[^"]+",l:"[^"]+",a:!1,e:!0,s:!1,v:2,([^{}]*?)fn:"fn_atbach_rabenu_hananel"\\}`, 'gi'), 1, (_, rest) => `{k:"@retired",l:"אטב״ח · הטבלה הישנה",a:!1,e:!0,s:!1,v:1,${rest}fn:"fn_atbach"}`);
  text = swap(text, /fn==="fn_atbach"/g, 1, () => 'fn==="fn_atbach_rabenu_hananel"');
  text = swap(text, /\{fn_atbach:"atb"/g, 1, () => '{fn_atbach_rabenu_hananel:"atb"');
  // The worked example (משיח), its letters and its sum.
  const word = 'משיח', sum = [...word].reduce((total, letter) => total + values[letter], 0);
  text = swap(text, new RegExp(`\\{input:"[^"]+",steps:\\[[^\\]]*\\],result:202,(semantics:\\{[^{}]*\\}),method_key:"${name}",provenance:\\{[^{}]*\\},([^{}]*)verification:\\{[^{}]*\\},execution_kind:"sql_function",method_version:1,`, 'gi'), 1, (_, semantics, rest) => {
    let running = 0;
    const steps = [...word].map((token, at) => `{index:${at + 1},scope:"letter",token:"${token}",position:${at + 1},transform:"substituted",base_value:${values[token]},contribution:${values[token]},running_subtotal:${running += values[token]},transformed_token:"${to(token)}"}`);
    return `{input:"${word}",steps:[${steps}],result:${sum},${semantics},method_key:"${ACTIVE}",provenance:{engine:"gematria",function:"fn_atbach_rabenu_hananel",method_version:2},${rest}verification:{parity:!0,trace_value:${sum},canonical_value:${sum}},execution_kind:"sql_function",method_version:2,`;
  });
  text = swap(text, new RegExp(`([{,])${name}:"[^"]+"(?=,"[^"]+":"[^"]+"\\}\\})`, 'gi'), 1, (_, before) => `${before}${ACTIVE}:"${[...word].map(to).join('')}"`);
  text = swap(text, new RegExp(`,${name}:202,`, 'gi'), 1, () => `,${ACTIVE}:${sum},`);
  // The name, wherever the document still says the old one as a key.
  text = swap(text, new RegExp(`(["|{,])${name}(?=["|:])`, 'gi'), 6, (_, before) => before + ACTIVE);
  // On the screen it is called what the rest of the site calls it.
  text = swap(text, /Z=e=>e===4\?("[^"]+"):ue\[e\]/g, 1, (_, triangle) => `Z=e=>e===4?${triangle}:ue[e]==="${ACTIVE}"?"${methodLabel(ACTIVE)}":ue[e]`);
  return text.replace('@retired', RETIRED);
}

// ZURIEL 22.12.2026: the Hall's working rooms are open to every visitor. The owner document (heichal-v20.html) itself never ships; this is the one
// derivation that does, with the same content. The artwork is loaded only by the screens that show it, and the document neither opens on
// its own nor reaches the network. The book "אהבת תורה" stays marked "בבנייה" in it, as in the owner document.
export const PUBLIC_LAB_PATH = 'royal337/heichal-lab.html';

export function publicLabDocument(source) {
  const files = new Map();
  let html = oneEngine(source);
  html = html.replace(/data:image\/webp;base64,([A-Za-z0-9+/=]{4000,})/g, (_, data) => {
    const bytes = Buffer.from(data, 'base64');
    const path = `royal337/lab/${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.webp`;
    files.set(path, bytes);
    return '/' + path;
  });
  const head = '<meta charset="utf-8">';
  if (!html.includes(head)) throw new Error('royal_lab_head_missing');
  html = html.replace(head, head + '<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'">'
    + '<script>if(parent===window)location.replace("/heichal")</script>');
  files.set(PUBLIC_LAB_PATH, Buffer.from(html));
  return files;
}
