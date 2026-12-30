// Shows the published versions. The page reads fine without it, and the download button always gets the newest one.
{
  const add = (parent, tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; parent.append(e); return e }
  const plain = s => s.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

  fetch('https://api.github.com/repos/ttaippu/lumora-downloads/releases?per_page=6').then(r => r.ok ? r.json() : []).then(list => {
    list = list.filter(r => !r.draft && !r.prerelease)
    if (!list.length) return
    document.getElementById('version').textContent = `Version ${list[0].tag_name.replace(/^v/, '')}, free.`
    const box = document.getElementById('releases')
    box.textContent = ''
    for (const r of list) {
      const a = add(box, 'article'), h = add(a, 'h3', r.tag_name.replace(/^v/, ''))
      add(h, 'time', new Date(r.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))
      let ul
      for (const line of (r.body || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
        if (/^[-*] /.test(line)) { ul = ul || add(a, 'ul'); add(ul, 'li', plain(line.slice(2))) }
        else { ul = null; add(a, line.startsWith('#') ? 'h4' : 'p', plain(line.replace(/^#+\s*/, ''))) }
      }
    }
  }).catch(() => {})
}
