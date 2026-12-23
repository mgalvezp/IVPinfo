(function () {
  const source = document.getElementById('source');
  const format = document.getElementById('format');
  const density = document.getElementById('density');
  const preview = document.getElementById('preview');
  const status = document.getElementById('status');
  const sizeLabel = document.getElementById('sizeLabel');
  const originalText = source.value;
  const measureCanvas = document.createElement('canvas');
  const measureContext = measureCanvas.getContext ? measureCanvas.getContext('2d') : null;
  let logoData = '';

  function xml(value) {
    return String(value == null ? '' : value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function normalize(value) {
    return String(value || '')
      .replaceAll('\\r', '')
      .replaceAll('\\n', '\n')
      .replaceAll('\\', '')
      .trim();
  }

  function removePrefix(value) {
    const prefixes = ['🔹', '✅', '💰', '🚗', '💳', '📲', '🚘', '🏍', '🛞', '📍'];
    let result = String(value || '').trim();
    prefixes.forEach(function (prefix) {
      if (result.startsWith(prefix)) result = result.slice(prefix.length).trim();
    });
    if (result.startsWith('-')) result = result.slice(1).trim();
    return result;
  }

  function parse(raw) {
    const lines = normalize(raw).split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
    const data = { title: lines[0] || 'Vehículo IVP AUTOS', specs: [], intro: '', features: [], price: '', ctas: [], footer: 'IVP AUTOS - Conduce calidad, vive confianza' };
    const labels = ['ÚNICO', 'ÚNICA', 'AÑO:', 'MOTOR:', 'TRANSMISIÓN:', 'TRACCIÓN:', 'KILOMETRAJE:', 'COLOR:', 'COMBUSTIBLE:', 'DUEÑO', 'DUEÑA'];
    lines.slice(1).forEach(function (line) {
      if (line.startsWith('#')) return;
      const value = removePrefix(line);
      const upper = value.toUpperCase();
      if (line.startsWith('🔹') || labels.some(function (label) { return upper.startsWith(label); })) data.specs.push(value);
      else if (line.startsWith('✅')) data.features.push(value);
      else if (line.startsWith('💰') || upper.startsWith('PRECIO:')) data.price = upper.startsWith('PRECIO:') ? value : 'Precio: ' + value;
      else if (line.startsWith('🚗') || line.startsWith('💳') || line.startsWith('📲')) data.ctas.push(value);
      else if ((line.startsWith('🚘') || line.startsWith('🏍') || line.startsWith('🛞') || line.startsWith('📍')) && !data.intro) data.intro = value;
      else if (line.startsWith('♦️') || upper.startsWith('IVP AUTOS')) data.footer = value.replaceAll('♦️', '').trim();
      else if (!data.intro && value.length > 10) data.intro = value;
    });
    return data;
  }

  function textWidth(text, size, weight) {
    if (!measureContext) return String(text || '').length * size * 0.55;
    measureContext.font = weight + ' ' + size + 'px Arial';
    return measureContext.measureText(String(text || '')).width;
  }

  function wrap(text, maxWidth, size, weight) {
    const words = String(text || '').split(' ').filter(Boolean);
    const rows = [];
    let row = '';
    words.forEach(function (word) {
      const next = row ? row + ' ' + word : word;
      if (textWidth(next, size || 30, weight || 400) > maxWidth && row) { rows.push(row); row = word; } else row = next;
    });
    if (row) rows.push(row);
    return rows.length ? rows : [''];
  }

  function textBlock(text, x, y, size, weight, color, maxWidth, lineHeight) {
    const rows = wrap(text, maxWidth, size, weight);
    let tspans = '';
    rows.forEach(function (row, index) { tspans += '<tspan x="' + x + '" dy="' + (index ? lineHeight : 0) + '">' + xml(row) + '</tspan>'; });
    return '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-family="Arial, Helvetica, sans-serif" font-size="' + size + '" font-weight="' + weight + '">' + tspans + '</text>';
  }

  function diamond(x, y) {
    return '<path d="M ' + x + ' ' + (y - 16) + ' L ' + (x + 16) + ' ' + y + ' L ' + x + ' ' + (y + 16) + ' L ' + (x - 16) + ' ' + y + ' Z" fill="#1688ff"/>';
  }

  function check(x, y) {
    return '<rect x="' + (x - 17) + '" y="' + (y - 17) + '" width="34" height="34" rx="8" fill="#17c94d"/><path d="M ' + (x - 9) + ' ' + y + ' l 7 7 13-16" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  function divider(y, width) {
    const lineY = y + 5;
    return '<line x1="64" y1="' + lineY + '" x2="' + (width - 64) + '" y2="' + lineY + '" stroke="#263341" stroke-width="2"/><line x1="64" y1="' + lineY + '" x2="184" y2="' + lineY + '" stroke="#ed1b24" stroke-width="5" stroke-linecap="round"/>';
  }

  function estimateHeight(data) {
    const scale = density.value === 'compact' ? 0.86 : 1;
    const bodyLine = Math.round(42 * scale);
    const featureLine = Math.round(37 * scale);
    let y = 70;
    const titleSize = Math.round(46 * scale);
    const titleRows = wrap(data.title, 952, titleSize, 800).slice(0, 4);
    y += titleRows.length * Math.round(titleSize * 1.05) + 42;
    data.specs.slice(0, 8).forEach(function (spec) {
      y += wrap(spec, 901, Math.round(31 * scale), 400).length * bodyLine + 7;
    });
    y += 18 + 55;
    if (data.intro) y += wrap('🚘  ' + data.intro, 952, Math.round(34 * scale), 800).length * Math.round(44 * scale) + 20;
    data.features.forEach(function (feature) {
      y += wrap(feature, 901, Math.round(28 * scale), 400).length * featureLine + 7;
    });
    y += 14 + 63;
    if (data.price) y += 62;
    y += 7 + 55 + data.ctas.length * Math.round(37 * scale);
    y += 20 + 70;
    y += wrap(data.footer, 866, Math.round(30 * scale), 800).length * 38;
    return Math.ceil((y + 150) / 10) * 10;
  }

  function getHeight(data) {
    const minimum = format.value === 'post' ? 1350 : format.value === 'story' ? 1920 : 900;
    return Math.max(minimum, estimateHeight(data));
  }

  function buildSvg(data, width, height) {
    const compact = density.value === 'compact';
    const scale = compact ? 0.86 : 1;
    const titleSize = Math.round(46 * scale), bodySize = Math.round(31 * scale), featureSize = Math.round(28 * scale);
    const bodyLine = Math.round(42 * scale), featureLine = Math.round(37 * scale);
    let y = 70;
    let parts = '<rect width="' + width + '" height="' + height + '" fill="#080e15"/><rect x="64" y="28" width="112" height="7" rx="4" fill="#ed1b24"/>';
    const titleRows = wrap(data.title, 952, titleSize, 800).slice(0, 4);
    let title = '<text x="64" y="' + y + '" fill="#f7f8fa" font-family="Arial, Helvetica, sans-serif" font-size="' + titleSize + '" font-weight="800">';
    titleRows.forEach(function (row, index) { title += '<tspan x="64" dy="' + (index ? Math.round(titleSize * 1.05) : 0) + '">' + xml(row) + '</tspan>'; });
    parts += title + '</text>';
    y += titleRows.length * Math.round(titleSize * 1.05) + 42;
    data.specs.slice(0, 8).forEach(function (spec) {
      const rows = wrap(spec, 901, bodySize, 400);
      parts += diamond(83, y - 9) + textBlock(rows.join(' '), 115, y, bodySize, 400, '#f0f3f6', 901, bodyLine);
      y += rows.length * bodyLine + 7;
    });
    y += 18;
    parts += divider(y, width);
    y += 55;
    if (data.intro) {
      const intro = '🚘  ' + data.intro;
      parts += textBlock(intro, 64, y, Math.round(34 * scale), 800, '#f7f8fa', 952, Math.round(44 * scale));
      y += wrap(intro, 952, Math.round(34 * scale), 800).length * Math.round(44 * scale) + 20;
    }
    data.features.forEach(function (feature) {
      const rows = wrap(feature, 901, featureSize, 400);
      parts += check(83, y - 9) + textBlock(rows.join(' '), 115, y, featureSize, 400, '#f0f3f6', 901, featureLine);
      y += rows.length * featureLine + 7;
    });
    y += 14;
    parts += divider(y, width);
    y += 63;
    if (data.price) {
      parts += textBlock('💰  ' + data.price, 64, y, Math.round(38 * scale), 800, '#ffffff', 952, 45);
      y += 62;
    }
    y += 7;
    parts += divider(y, width);
    y += 55;
    data.ctas.forEach(function (cta) {
      parts += textBlock(cta, 85, y, Math.round(26 * scale), 500, '#f1f4f6', 931, Math.round(34 * scale));
      y += Math.round(37 * scale);
    });
    y += 20;
    parts += divider(y, width);
    y += 70;
    parts += '<text x="64" y="' + y + '" fill="#ed1b24" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="900">◆ ◆</text>';
    parts += textBlock(data.footer, 150, y + 3, Math.round(30 * scale), 800, '#ffffff', 866, 38);
    if (logoData) parts += '<image href="' + logoData + '" x="' + (width - 300) + '" y="' + (height - 125) + '" width="230" height="80" preserveAspectRatio="xMidYMid meet"/>';
    parts += '<text x="64" y="' + (height - 42) + '" fill="#5fafff" font-family="Arial, Helvetica, sans-serif" font-size="22">#IVPAutos</text>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' + parts + '</svg>';
  }

  function render() {
    const data = parse(source.value);
    const width = 1080, height = getHeight(data);
    sizeLabel.textContent = width + ' × ' + height + ' px';
    preview.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    preview.setAttribute('width', width);
    preview.setAttribute('height', height);
    const svg = buildSvg(data, width, height);
    preview.innerHTML = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
    status.textContent = data.specs.length + ' datos técnicos · ' + data.features.length + ' características detectadas';
    status.className = 'status ok';
  }

  function filenameFromTitle(title) {
    let name = String(title || '').trim();
    const separator = name.indexOf(' - ');
    if (separator >= 0) name = name.slice(0, separator).trim();
    name = name
      .replaceAll('.', '')
      .replaceAll('/', '')
      .replaceAll('\\', '')
      .replaceAll(':', '')
      .replaceAll('*', '')
      .replaceAll('?', '')
      .replaceAll('"', '')
      .replaceAll('<', '')
      .replaceAll('>', '')
      .replaceAll('|', '')
      .replaceAll('  ', ' ')
      .trim();
    return name || 'IVP_Autos_Ficha';
  }

  function download(type) {
    const data = parse(source.value);
    const height = getHeight(data);
    const svg = buildSvg(data, 1080, height);
    const fileName = filenameFromTitle(data.title);
    if (type === 'svg') {
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName + '.svg';
      link.click();
      URL.revokeObjectURL(url);
      return;
    }
    const image = new Image();
    image.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = fileName + '.png';
      link.click();
    };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  source.addEventListener('input', render);
  format.addEventListener('change', render);
  density.addEventListener('change', render);
  document.getElementById('downloadPng').addEventListener('click', function () { download('png'); });
  document.getElementById('downloadSvg').addEventListener('click', function () { download('svg'); });
  document.getElementById('reset').addEventListener('click', function () {
    source.value = originalText;
    render();
  });
  document.getElementById('copyText').addEventListener('click', function () {
    navigator.clipboard.writeText(normalize(source.value));
    status.textContent = 'Texto limpio copiado al portapapeles.';
    status.className = 'status ok';
  });

  fetch('assets/LOGO VECTORIZADO 2.webp')
    .then(function (response) { return response.blob(); })
    .then(function (blob) {
      return new Promise(function (resolve) {
        const reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.readAsDataURL(blob);
      });
    })
    .then(function (data) { logoData = data; render(); })
    .catch(render);
})();
