(() => {
  const API_URL = 'https://api.github.com/repos/kiadtisak305/7K-Rebirth-CardHelper-Releases/releases';

  const navVersion = document.getElementById('navVersion');
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadMeta = document.getElementById('downloadMeta');
  const releaseTag = document.getElementById('releaseTag');
  const releaseDate = document.getElementById('releaseDate');
  const releaseFile = document.getElementById('releaseFile');
  const releaseNotes = document.getElementById('releaseNotes');
  const oldVersionsCount = document.getElementById('oldVersionsCount');
  const oldVersionList = document.getElementById('oldVersionList');

  function appendFormattedInline(parent, text) {
    const tokenPattern = /(\*\*(.+?)\*\*|`([^`]+)`)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenPattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      if (match[2] !== undefined) {
        const strong = document.createElement('strong');
        strong.textContent = match[2];
        parent.appendChild(strong);
      } else if (match[3] !== undefined) {
        const code = document.createElement('code');
        code.textContent = match[3];
        parent.appendChild(code);
      }
      lastIndex = tokenPattern.lastIndex;
    }

    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function parseSemver(tag) {
    if (typeof tag !== 'string') return null;
    const match = tag.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  function compareReleasesDesc(a, b) {
    const va = parseSemver(a.tag_name);
    const vb = parseSemver(b.tag_name);
    if (va && vb) {
      for (let i = 0; i < 3; i++) {
        if (va[i] !== vb[i]) return vb[i] - va[i];
      }
    }
    const ta = Date.parse(a.published_at || '') || 0;
    const tb = Date.parse(b.published_at || '') || 0;
    return tb - ta;
  }

  function findInstallerAsset(release) {
    const assets = Array.isArray(release.assets) ? release.assets : [];
    return (
      assets.find(a =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.exe') &&
        a.name.toLowerCase().includes('setup')
      ) ||
      assets.find(a => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.exe')) ||
      null
    );
  }

  function parseNoteLines(body, maxLines) {
    if (typeof body !== 'string' || !body.trim()) return [];
    const lines = body
      .split(/\r?\n/)
      .map(l => l.trim().replace(/^[-*•]\s*/, ''))
      .filter(Boolean);
    return typeof maxLines === 'number' ? lines.slice(0, maxLines) : lines;
  }

  function formatThaiDate(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(new Date(iso));
    } catch {
      return '';
    }
  }

  function renderOlderVersions(olderReleases) {
    if (!oldVersionList || !oldVersionsCount) return;

    oldVersionList.textContent = '';
    const valid = olderReleases.filter(r => Boolean(findInstallerAsset(r)));
    oldVersionsCount.textContent = `${valid.length} เวอร์ชัน`;

    if (valid.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'old-version-empty';
      empty.textContent = 'ยังไม่มีเวอร์ชันก่อนหน้า';
      oldVersionList.appendChild(empty);
      return;
    }

    for (const rel of valid) {
      const installer = findInstallerAsset(rel);
      const tag = rel.tag_name || '';
      const sizeMb = installer.size > 0 ? `${(installer.size / 1048576).toFixed(1)} MB` : '';
      const dateText = formatThaiDate(rel.published_at);
      const lines = parseNoteLines(rel.body, 3);

      const item = document.createElement('div');
      item.className = 'old-version-item';

      const info = document.createElement('div');
      info.className = 'old-version-info';

      const meta = document.createElement('div');
      meta.className = 'old-version-meta';

      if (tag) {
        const tagEl = document.createElement('span');
        tagEl.className = 'old-version-tag';
        tagEl.textContent = tag;
        meta.appendChild(tagEl);
      }
      if (sizeMb) {
        const sizeEl = document.createElement('span');
        sizeEl.className = 'old-version-size';
        sizeEl.textContent = sizeMb;
        meta.appendChild(sizeEl);
      }
      if (dateText) {
        const dateEl = document.createElement('span');
        dateEl.className = 'old-version-date';
        dateEl.textContent = dateText;
        meta.appendChild(dateEl);
      }
      info.appendChild(meta);

      const fileEl = document.createElement('div');
      fileEl.className = 'old-version-file';
      fileEl.textContent = installer.name;
      info.appendChild(fileEl);

      if (lines.length > 0) {
        const ul = document.createElement('ul');
        ul.className = 'old-version-notes';
        for (const line of lines) {
          const li = document.createElement('li');
          appendFormattedInline(li, line);
          ul.appendChild(li);
        }
        info.appendChild(ul);
      }

      const btn = document.createElement('a');
      btn.className = 'btn-download-sm';
      btn.href = installer.browser_download_url;
      btn.rel = 'noopener';
      btn.textContent = tag ? `ดาวน์โหลด ${tag}` : 'ดาวน์โหลด';

      item.appendChild(info);
      item.appendChild(btn);
      oldVersionList.appendChild(item);
    }
  }

  async function syncReleases() {
    try {
      const resp = await fetch(API_URL, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (!resp.ok) return;
      const raw = await resp.json();
      if (!Array.isArray(raw)) return;

      const releases = raw
        .filter(r => r && !r.draft && !r.prerelease)
        .sort(compareReleasesDesc);

      if (releases.length === 0) return;

      const latest = releases[0];
      const tag = latest.tag_name || '';
      const installer = findInstallerAsset(latest);

      if (tag) {
        navVersion.textContent = tag;
        releaseTag.textContent = tag;
      }

      if (latest.published_at) {
        releaseDate.textContent = `เผยแพร่ ${formatThaiDate(latest.published_at)}`;
      }

      if (installer) {
        const sizeMb = installer.size > 0 ? `${(installer.size / 1048576).toFixed(1)} MB` : '';
        downloadBtn.href = installer.browser_download_url;
        downloadMeta.textContent = [tag, sizeMb, 'รวม .NET 10 ในตัว'].filter(Boolean).join(' • ');
        releaseFile.textContent = installer.name;
      }

      const lines = parseNoteLines(latest.body);
      if (lines.length > 0) {
        releaseNotes.textContent = '';
        for (const line of lines) {
          const li = document.createElement('li');
          appendFormattedInline(li, line);
          releaseNotes.appendChild(li);
        }
      }

      renderOlderVersions(releases.slice(1));
    } catch {
      // Fallback HTML values already cover v1.1.0 and v1.0.0
    }
  }

  // Lightbox for preview screenshot
  const previewFrame = document.getElementById('previewFrame');
  const lightbox = document.getElementById('lightbox');
  const lightboxClose = document.getElementById('lightboxClose');

  function openLightbox() {
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  previewFrame.addEventListener('click', openLightbox);
  previewFrame.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox();
    }
  });
  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
  });

  syncReleases();
})();
