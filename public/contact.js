if (window.CONFIG?.contact) { const p = document.getElementById('contact'), a = p.querySelector('a'); a.href = 'mailto:' + CONFIG.contact; a.textContent = CONFIG.contact; p.hidden = false; }
