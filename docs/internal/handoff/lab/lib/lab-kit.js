/* Small helpers shared by the lab pages: colors, reduced motion, downloads, crisp canvases. */
window.Kit = {
  SIG: ['#f5c518', '#0066ff', '#e10600', '#00a651'], INK: '#0a0a0a', CREAM: '#f6f3ec', PAPER: '#fffcf7',
  rm: matchMedia('(prefers-reduced-motion:reduce)').matches,
  saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); },
  savePNG(canvas, name) { canvas.toBlob(b => Kit.saveBlob(b, name), 'image/png'); },
  saveText(text, name, type) { Kit.saveBlob(new Blob([text], { type: type || 'text/plain' }), name); },
  /* size a canvas to its CSS box at device pixel ratio; returns ctx already scaled to CSS pixels */
  fit(canvas) { const d = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); const x = canvas.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x, w: r.width, h: r.height, d }; },
  /* isometric box: centre-bottom (cx, cy), width w, height hh, top color */
  box(x, cx, cy, w, hh, top) { const t = w / 2, u = w / 4;
    x.fillStyle = '#0a0a0a'; x.beginPath(); x.moveTo(cx - t, cy - hh); x.lineTo(cx, cy - hh + u); x.lineTo(cx, cy + u); x.lineTo(cx - t, cy); x.closePath(); x.fill();
    x.fillStyle = '#3a3a3a'; x.beginPath(); x.moveTo(cx + t, cy - hh); x.lineTo(cx, cy - hh + u); x.lineTo(cx, cy + u); x.lineTo(cx + t, cy); x.closePath(); x.fill();
    x.fillStyle = top; x.beginPath(); x.moveTo(cx, cy - hh - u); x.lineTo(cx + t, cy - hh); x.lineTo(cx, cy - hh + u); x.lineTo(cx - t, cy - hh); x.closePath(); x.fill(); x.lineWidth = Math.max(1, w / 40); x.strokeStyle = '#0a0a0a'; x.stroke(); }
};
