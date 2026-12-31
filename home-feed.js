// Shared by the French, German and Italian home pages.
(() => {
    'use strict';
    const lang = document.documentElement.lang;
    const t = (fr, de, it) => ({fr, de, it})[lang];
    const byId = id => document.getElementById(id);
    const now = new Date();
    const twoDigits = n => String(n).padStart(2, '0');
    const today = [now.getFullYear(), twoDigits(now.getMonth() + 1), twoDigits(now.getDate())].join('-');
    const dateLabel = day => day.split('-').reverse().join('.');
    const speechDay = row => String(row.date).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    const inPeriod = (day, since) => day > since && day <= today;
    const recentLabel = t('14 derniers jours', 'Letzte 14 Tage', 'Ultimi 14 giorni');

    // Calendar arithmetic on ISO dates avoids a one-hour drift at daylight saving transitions.
    function shift(day, days) {
        const date = new Date(day + 'T00:00:00Z');
        date.setUTCDate(date.getUTCDate() + days);
        return date.toISOString().slice(0, 10);
    }

    function previousMonth(day) {
        const [year, month, number] = day.split('-').map(Number);
        const last = new Date(Date.UTC(year, month - 1, 0));
        last.setUTCDate(Math.min(number, last.getUTCDate()));
        return last.toISOString().slice(0, 10);
    }

    function selectPeriod(sessions) {
        const noon = day => new Date(day + 'T12:00:00');
        const active = sessions.find(s => now >= noon(s.start) && now < noon(s.end));
        if (active) return {phase: 'session', session: active};

        const last = sessions.filter(s => now >= noon(s.end))
            .sort((a, b) => b.end.localeCompare(a.end))[0];
        if (last && now < noon(shift(last.end, 14))) return {phase: 'post', session: last};
        return {phase: 'off', session: null};
    }

    const shortLimit = shift(today, -14);
    const monthLimit = previousMonth(today);
    const newLimit = shift(today, -4);
    const objects = byId('objectsList');
    const debates = byId('debatesSummary');
    const messages = byId('messageList');

    function addPeriod(container, text) {
        const label = document.createElement('small');
        label.textContent = text;
        container.closest('section').querySelector('h2').append(label);
    }

    // Each glyph contains seven rows of five pixels. Keep the message readable by screen readers.
    const glyph = {
        A: [14,17,17,31,17,17,17],B: [30,17,17,30,17,17,30],C: [15,16,16,16,16,16,15],
        D: [30,17,17,17,17,17,30],E: [31,16,16,30,16,16,31],F: [31,16,16,30,16,16,16],G: [15,16,16,23,17,17,15],
        H: [17,17,17,31,17,17,17],I: [31,4,4,4,4,4,31],J: [7,2,2,2,2,18,12],K: [17,18,20,24,20,18,17],
        L: [16,16,16,16,16,16,31],M: [17,27,21,21,17,17,17],N: [17,25,25,21,19,19,17],
        O: [14,17,17,17,17,17,14],P: [30,17,17,30,16,16,16],Q: [14,17,17,17,21,18,13],
        R: [30,17,17,30,20,18,17],S: [15,16,16,14,1,1,30],T: [31,4,4,4,4,4,4],U: [17,17,17,17,17,17,14],
        V: [17,17,17,17,17,10,4],W: [17,17,17,21,21,21,10],X: [17,17,10,4,10,17,17],Y: [17,17,10,4,4,4,4],Z: [31,1,2,4,8,16,31]
    };

    function pixelTitle(text, scale) {
        let path = '', x = 0;
        for (const ch of text) {
            if (ch === ' ') { x += 3; continue; }
            if (ch === 'É') path += `M${x+2} 1h2v1h-2zM${x+3} 0h2v1h-2z`;
            if (ch === 'À') path += `M${x+1} 1h2v1h-2zM${x} 0h2v1h-2z`;
            glyph[ch.normalize('NFD')[0]].forEach((row, y) => {
                for (let col = 0; col < 5; col++) {
                    if (row & (16 >> col)) path += `M${x + col} ${y + 3}h1v1h-1z`;
                }
            });
            x += 6;
        }
        return `<svg aria-hidden="true" width="${scale * x}" viewBox="0 0 ${x - 1} 10"
            shape-rendering="crispEdges"><path d="${path}" fill="currentColor"/></svg>`;
    }

    function empty(container) {
        const msg = t('Pas de nouvelles actualités', 'Keine Neuigkeiten', 'Nessuna novità');
        const text = msg.toUpperCase();
        const lines = lang === 'fr' ? ['PAS DE NOUVELLES', 'ACTUALITÉS'] : [text];
        container.innerHTML = `<div class="tele">
            <span class="sr-only">${msg}</span>${pixelTitle(text, 3)}
            <span class="tt-narrow">${lines.map(line => pixelTitle(line, 2.5)).join('')}</span>
        </div>`;
    }

    function councilCard({row, report}, ledger) {
        const v = row.versions[lang];
        const edition = report && [lang, 'fr', 'de', 'it'].find(l => row.versions[l]?.passages?.length);
        const pdf = new URL(report ? row.versions[edition].passages[0].url : v.pdf);
        if (!report) pdf.hash = 'page=' + v.page;
        const page = pdf.hash.match(/^#page=([1-9]\d*)$/)?.[1];
        if (!page || !/^https:\/\/(fedlex\.data\.admin|www\.sem\.admin|backend\.bag\.admin|www\.parlament|www\.(?:bsv|bag|newsd|efd|efv|bakom|bk)\.admin)\.ch\//.test(pdf.href)) {
            throw new Error('Invalid Federal Council reference');
        }
        const type = report ? t('Rapport','Bericht','Rapporto') : t('Message','Botschaft','Messaggio');
        const card = document.createElement('a');
        card.className = 'intervention-card msg';
        card.classList.toggle('card-new', inPeriod(row.date, newLimit));
        card.href = pdf.href;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.title = t('Ouvrir le PDF à la page', 'PDF öffnen auf Seite', 'Apri il PDF a pagina') + ' ' + page;
        card.innerHTML = `<div class="card-header"><span class="card-id"></span></div>
            <div class="card-title"></div>
            <div class="card-footer${report ? '' : ' message-footer'}">
                <span class="card-author"></span>
                ${report ? '<time></time>' : councilDates(row, ledger)}
            </div>
            <span class="sr-only"></span>`;
        card.querySelector('.card-id').textContent = report ? v.reference : row.id + ' (' + v.reference + ')';
        card.querySelector('.card-title').textContent = auditNumbers.text(v.title);
        card.querySelector('.card-author').textContent = report
            ? type + (edition === lang ? '' : ' (' + edition.toUpperCase() + ')')
            : type + (v.status ? ' · ' + v.status : '');
        if (report) {
            card.querySelector('time').dateTime = row.date;
            card.querySelector('time').textContent = dateLabel(row.date);
        }
        card.querySelector('.sr-only').textContent = card.title;
        return card;
    }

    function renderCouncil([letters, inventory]) {
        const entries = [
            ...(letters.value?.messages || []).map(row => ({row, report: false})),
            ...(inventory.value?.reports || []).map(row => ({row, report: true}))
        ];
        const rows = entries.filter(({row}) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && inPeriod(row.date, monthLimit))
            .sort((a, b) => b.row.date.localeCompare(a.row.date) || b.row.id.localeCompare(a.row.id)).slice(0, 3);
        if (rows.length) {
            messages.replaceChildren(...rows.map(entry => councilCard(entry, letters.value?.fedlexLedger)));
            addPeriod(messages, t('Moins d’un mois', 'Letzter Monat', 'Ultimo mese'));
        } else {
            messages.replaceChildren();
        }
        const failed = [letters, inventory].find(feed => feed.status === 'rejected');
        if (failed) {
            const note = document.createElement('p');
            unavailable(note, failed.reason);
            messages.append(note);
        } else if (!rows.length) empty(messages);
    }

    function recentDate(day, prefix = '') {
        return `<time class="recent-date" datetime="${day}">${prefix}${dateLabel(day)}</time>`;
    }

    function renderObjects(data, {phase, session}) {
        const items = data.items.filter(row => row.date <= today).map(row => ({
            ...row, date_maj: row.date_maj > row.date && row.date_maj <= today ? row.date_maj : row.date
        }));
        const ids = data.meta?.new_ids || [];
        if (phase === 'session') return displayNewObjectsDuringSession(items, ids, session);
        if (phase === 'post') {
            const summary = data.session_summary;
            if (summary?.session_id === session.id && summary.interventions) {
                displayObjectsList(summary, ids, items, session);
                return displaySessionSummary(summary, session);
            }
            displayLatestUpdatedTitle();
            return items.length ? displayLatestUpdatedObjects(items) : empty(objects);
        }
        const recent = items.filter(row => inPeriod(row.date_maj, shortLimit));
        if (!recent.length) return empty(objects);
        addPeriod(objects, recentLabel);
        displayLatestUpdatedObjects(recent, row => recentDate(row.date_maj, row.date_maj > row.date
            ? t('Mis à jour le ', 'Aktualisiert am ', 'Aggiornato il ')
            : t('Déposé le ', 'Eingereicht am ', 'Presentato il ')));
    }

    function renderDebates(data, {session}) {
        const items = data.items.filter(row => speechDay(row) <= today);
        if (session) return displayDebatesSummary({...data, items}, session);
        const recent = items.filter(row => inPeriod(speechDay(row), shortLimit));
        if (!recent.length) return empty(debates);
        addPeriod(debates, recentLabel);
        displayDebatesSummary({items: recent}, null, row => recentDate(speechDay(row)));
    }

    function renderBanner({phase, session}) {
        document.body.dataset.phase = phase;
        byId('summaryText').hidden = phase !== 'post';
        if (phase === 'off') {
            byId('summaryTitle').textContent = t('Actualités hors session',
                'Aktuelles zwischen den Sessionen', 'Attualità fuori sessione');
        }
        if (isNationalDay()) {
            showNationalDayBanner(t('Bonne fête nationale !', 'Schönen Nationalfeiertag!', 'Buona festa nazionale!'),
                t('1er août ', '1. August ', '1° agosto ') + now.getFullYear());
            byId('heroBanner').style.display = 'none';
        } else if (phase === 'session') {
            showSessionAnimation(session);
        }
    }

    async function load(path) {
        const response = await fetch(path);
        if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
        return response.json();
    }

    // Independent feeds: keep the other sections available if one source is unavailable.
    function unavailable(container, error) {
        console.error(error);
        container.textContent = t('Données momentanément indisponibles.',
            'Daten vorübergehend nicht verfügbar.', 'Dati temporaneamente non disponibili.');
        if (container === objects && document.body.dataset.phase === 'post') displayLatestUpdatedTitle();
    }

    Promise.allSettled([load('council_data.json'), load('council_reports.json')])
        .then(renderCouncil).catch(error => unavailable(messages, error));
    const period = load(SESSIONS_URL).then(data => {
        const selected = selectPeriod(data.sessions);
        renderBanner(selected);
        return selected;
    });
    period.catch(error => unavailable(byId('summaryTitle'), error));
    Promise.all([load(DATA_URL), period]).then(([data, selected]) => renderObjects(data, selected))
        .catch(error => unavailable(objects, error));
    Promise.all([load(DEBATES_URL), period]).then(([data, selected]) => renderDebates(data, selected))
        .catch(error => unavailable(debates, error));
})();
