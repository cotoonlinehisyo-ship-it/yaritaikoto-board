// 画面側の保存の窓口。Windowsアプリではパソコン内の保存（main.js）、
// Webページ版ではそのブラウザーの中（localStorage）につなぐ。どちらも記録を外部へ送らない
{
  const store = window.boardStore || webStore();
  let docs = {};
  const subs = [];
  const emit = () => subs.forEach(([c, f]) => f({
    metadata: { fromCache: false },
    docs: Object.entries(docs).filter(([p]) => p.startsWith(c + '/')).map(([p, d]) => ({ id: p.split('/')[1], data: () => d }))
  }));
  const write = async (p, d) => { docs = await store.write(p, d); emit(); };
  store.onChange(d => { docs = d; emit(); });
  window.openBoard = async () => {
    docs = await store.all();
    return {
      doc: p => ({ set: d => write(p, d), delete: () => write(p, null) }),
      collection: c => ({ onSnapshot: f => { subs.push([c, f]); emit(); } })
    };
  };

  function webStore() {
    const KEY = 'yaritaikoto-board', $ = s => document.querySelector(s);
    const isDoc = (p, d) => /^(books|wishes)\/[\w-]+$/.test(p) && d && typeof d === 'object' && !Array.isArray(d) && typeof d.title === 'string';
    const parse = text => {
      const o = JSON.parse(text);
      if (!o || o.app !== KEY || !o.docs || typeof o.docs !== 'object') throw new Error('形式が違います');
      for (const [p, d] of Object.entries(o.docs)) if (!isDoc(p, d)) throw new Error('形式が違います');
      return o.docs;
    };
    const text = d => JSON.stringify({ app: KEY, version: 1, docs: d }, null, 2);
    const read = () => { const t = localStorage.getItem(KEY); return t ? parse(t) : {}; };
    const put = d => { localStorage.setItem(KEY, text(d)); return d; };
    let changed = () => {};
    // 別のタブで書き換えたときも、画面をそろえる
    addEventListener('storage', e => { if (e.key === KEY || e.key === null) try { changed(read()); } catch {} });

    $('#web').hidden = false;
    const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const touch = matchMedia('(pointer: coarse)').matches;
    $('#home').hidden = home || !touch;
    $('#out').onclick = async () => {
      let body;
      try { body = text(read()); } catch { return alert('記録を読み込めないため、書き出せませんでした。'); }
      const f = new File([body], 'やりたいことボードの記録.json', { type: 'application/json' });
      if (touch && navigator.canShare && navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    $('#in').onclick = () => $('#file').click();
    $('#file').onchange = async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      let add;
      try { add = parse(await f.text()); } catch { return alert('読み込めませんでした。このボードで書き出した記録を選んでください。'); }
      if (!confirm(`${Object.keys(add).length}件の記録を読み込みます。\n今ある記録は残ります。同じ記録がある場合は、読み込む内容に置き換わります。`)) return;
      try { changed(put({ ...read(), ...add })); } catch { alert('保存できませんでした。端末の空き容量を確認してください。'); }
    };
    if (location.protocol !== 'file:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

    return {
      all: async () => {
        try { return read(); }
        catch (e) { // 壊れた記録は別名で残してから、空で始める
          const t = localStorage.getItem(KEY);
          if (t === null) throw e;
          localStorage.setItem(KEY + '-読めなかった記録-' + Date.now(), t);
          localStorage.removeItem(KEY);
          alert('記録を読み込めませんでした。元の記録はブラウザーの中に別名で残し、空の状態で始めます。');
          return {};
        }
      },
      write: async (p, d) => {
        const next = { ...read() };
        if (d === null) delete next[p];
        else { if (!isDoc(p, d)) throw new Error('保存できない内容です'); next[p] = d; }
        put(next);
        // 端末の容量が減っても記録が自動で消されにくいよう、ブラウザーに頼む
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        return next;
      },
      onChange: f => { changed = f; }
    };
  }
}
