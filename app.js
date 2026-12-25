(() => {
  const API_URL = 'https://api.github.com/repos/kiadtisak305/7K-Rebirth-CardHelper-Releases/releases/latest';

  const navVersion = document.getElementById('navVersion');
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadMeta = document.getElementById('downloadMeta');
  const releaseTag = document.getElementById('releaseTag');
  const releaseDate = document.getElementById('releaseDate');
  const releaseFile = document.getElementById('releaseFile');
  const releaseNotes = document.getElementById('releaseNotes');
  const releasePageLink = document.getElementById('releasePageLink');

  function formatInline(text) {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function formatThaiDate(iso) {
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

  async function syncLatestRelease() {
    try {
      const resp = await fetch(API_URL, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (!resp.ok) return;
      const data = await resp.json();
      const tag = data.tag_name || '';
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const installer = assets.find(a =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.exe') &&
        a.name.toLowerCase().includes('setup')
      );

      if (tag) {
        navVersion.textContent = tag;
        releaseTag.textContent = tag;
      }

      if (data.published_at) {
        releaseDate.textContent = `เผยแพร่ ${formatThaiDate(data.published_at)}`;
      }

      if (data.html_url) {
        releasePageLink.href = data.html_url;
      }

      if (installer) {
        const sizeMb = installer.size > 0 ? `${(installer.size / 1048576).toFixed(1)} MB` : '';
        downloadBtn.href = installer.browser_download_url;
        downloadMeta.textContent = [tag, sizeMb, 'รวม .NET 10 ในตัว'].filter(Boolean).join(' • ');
        releaseFile.textContent = installer.name;
      }

      if (typeof data.body === 'string' && data.body.trim()) {
        const lines = data.body
          .split(/\r?\n/)
          .map(l => l.trim().replace(/^[-*•]\s*/, ''))
          .filter(Boolean);
        if (lines.length > 0) {
          releaseNotes.innerHTML = lines.map(l => `<li>${formatInline(l)}</li>`).join('');
        }
      }
    } catch {
      // Fallback HTML values already point to v1.1.0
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

  syncLatestRelease();
})();
