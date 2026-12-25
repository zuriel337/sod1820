// The answer shown while it is written: `text` events carry the checked sentences so far, the closing `done` event is the ordinary answer.
// A stream that ends without it gives null, and is never taken for a reading.
export async function readNumberStream(response, onText) {
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '', shown = '', done = null;
  for (;;) {
    const chunk = await reader.read();
    buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop();
    for (const block of blocks) {
      const event = /^event: (.*)$/m.exec(block)?.[1];
      const data = JSON.parse(/^data: (.*)$/m.exec(block)?.[1] || 'null');
      if (event === 'done') done = data;
      else if (event === 'text' && data) { shown = data.add != null ? shown + data.add : String(data.text || ''); onText?.(shown); }
    }
    if (chunk.done) return done;
  }
}
