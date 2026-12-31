// Shared by the three language editions of the Federal Council pages.
(() => {
    'use strict';
    const lang = document.documentElement.lang;
    const t = (fr, de, it) => ({fr, de, it})[lang];
    const main = document.querySelector('#council');
    const stats = document.body.dataset.view === 'council_stats';
    const suffix = lang === 'fr' ? '' : '_' + lang;
    const params = new URLSearchParams(location.search);
    const heading = main.querySelector('h2').textContent;
    const council = t('Conseil fédéral', 'Bundesrat', 'Consiglio federale');
    const message = t('Message', 'Botschaft', 'Messaggio');
    const messages = t('Messages', 'Botschaften', 'Messaggi');
    const pageLabel = t('p.', 'S.', 'pag.');
    const pageLinkLabel = (label, page) => label + ' (' + pageLabel + page + ')';
    const allYears = t('Toutes les années', 'Alle Jahre', 'Tutti gli anni');
    const motion = t('Motion', 'Motion', 'Mozione');
    const statusLabel = t('État du dossier', 'Stand der Beratungen', 'Stato delle deliberazioni');
    const topicLabel = t('Domaine', 'Thema', 'Tematica');
    // Use the same Curia Vista status key in all three language editions.
    const statusOf = row => row.versions.fr.status;
    const shortStatuses = new Map([
        ['Liquidé', t('Terminé', 'Erledigt', 'Concluso')],
        ['En commission du Conseil des États', t('Commission des États', 'Kommission Ständerat', 'Commissione degli Stati')],
        ['En commission du Conseil national', t('Commission du National', 'Kommission Nationalrat', 'Commissione del Nazionale')],
        ['Plusieurs projets en délibération', t('En délibération', 'In Beratung', 'In deliberazione')]
    ]);
    const categories = {
        work: t('Rapport, audit ou étude du CDF', 'Bericht, Prüfung oder Studie der EFK', 'Rapporto, verifica o studio del CDF'),
        audit: t('Avec numéro d’audit', 'Mit Prüfungsnummer', 'Con numero di verifica'),
        otherWork: t('Référence sans numéro d’audit', 'Verweis ohne Prüfungsnummer', 'Riferimento senza numero di verifica'),
        mention: t('Autres mentions du CDF', 'Weitere Erwähnungen der EFK', 'Altre menzioni del CDF'),
        motion: t('Avec motion répertoriée', 'Mit erfasster Motion', 'Con mozione censita')
    };
    const byId = id => document.getElementById(id);
    const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const date = s => s.split('-').reverse().join('.');
    const pct = (n, total) => !total ? '—' : (n / total).toLocaleString(lang + '-CH',
        {style: 'percent', maximumFractionDigits: 1});
    const external = (url, label) => {
        if (!/^https:\/\/(fedlex\.data\.admin|www\.sem\.admin|backend\.bag\.admin|www\.efk\.admin|www\.parlament|www\.(?:bsv|bag|bk|newsd|efd|efv|bakom)\.admin)\.ch\//.test(url)) return esc(label);
        return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
    };
    function parliament(id) {
        const [year, number] = id.split('.');
        const affair = '20' + year + number.padStart(4, '0');
        return `https://www.parlament.ch/${lang}/ratsbetrieb/suche-curia-vista/geschaeft?AffairId=${affair}`;
    }
    const pdf = (edition, page) => edition.pdf + '#page=' + page;
    const option = (key, label) => `<option value="${esc(key)}">${esc(label)}</option>`;
    const pageSize = 10;
    const yearOf = row => row.date.slice(0, 4);
    const category = row => row.audits.length ? 'audit' : row.workPagesFR.length ? 'otherWork' : 'mention';
    function matches(row, type) {
        if (type === 'work') return row.workPagesFR.length > 0;
        if (type === 'motion') return row.motions.length > 0;
        return category(row) === type;
    }

    function saveState(values) {
        const qs = new URLSearchParams();
        for (const [key, value] of Object.entries(values)) if (value) qs.set(key, value);
        const query = qs.size ? '?' + qs : '';
        history.replaceState(null, '', location.pathname + query);
        document.querySelectorAll('.lang-switcher a').forEach(a => { a.search = query; });
        document.querySelectorAll('.nav-group:last-child a').forEach(a => {
            a.setAttribute('href', a.getAttribute('href').split('?')[0] + (values.year ? '?year=' + values.year : ''));
        });
    }

    function listURL(year, topic) {
        const q = new URLSearchParams();
        if (year) q.set('year', year);
        if (topic) q.set('topic', topic);
        return 'council' + suffix + '.html' + (q.size ? '?' + q : '');
    }

    function card(row, ledger) {
        const v = row.versions[lang];
        const domains = Object.values(row.topics || {}).map(topic => topic[lang]).join(' · ');
        const excerpt = esc(auditNumbers.text(v.excerpt)).replace(/Contrôle fédéral de[s]? finances|Eidgenössische[snrm]? Finanzkontrolle|Controllo federale delle finanze|\b(?:CDF|EFK)(?![a-z])/gi, '<mark>$&</mark>');
        const audits = row.audits.map(a => {
            const label = t('Audit','Prüfung','Verifica') + ' ' + auditNumbers.format(a.number);
            const url = a.urls?.[lang] || a.url;
            return url ? external(url, label) : `<span>${esc(label)}</span>`;
        });
        const motions = row.motions.map(m => {
            const relation = m.direct
                ? t('lien explicite avec le CDF', 'direkter Bezug zur EFK', 'legame esplicito con il CDF')
                : t('citée dans un autre passage', 'an anderer Stelle erwähnt', 'citata in un altro passaggio');
            return `<span>${motion} ${esc(m.number)} (${relation})</span>`;
        });
        return `<article class="card">
            <div class="card-header">
                <span class="card-id">${esc(row.id)} <span class="gazette">(${esc(v.reference)})</span></span>
                <div class="card-badges">
                    <span class="badge badge-type">${message}</span>
                    <span class="badge badge-status dossier-status${statusOf(row) === 'Liquidé' ? ' closed' : ''}" title="${statusLabel}">
                        ${esc(v.status || t('État non renseigné','Stand unbekannt','Stato non disponibile'))}
                    </span>
                </div>
            </div>
            <h3 class="card-title">${external(parliament(row.id), auditNumbers.text(v.title))}</h3>
            <div class="card-meta">
                <span>🏛️ ${council}</span>
                ${councilDates(row, ledger)}
                ${domains ? `<span class="card-topics">${esc(domains)}</span>` : ''}
                ${motions.join('')}
            </div>
            <blockquote>${excerpt}</blockquote>
            <div class="links">
                ${external(pdf(v, v.page), pageLinkLabel(message, v.page))}
                ${external(parliament(row.id), 'Curia Vista')}
                ${audits.join(' ')}
            </div>
        </article>`;
    }

    const report = t('Rapport', 'Bericht', 'Rapporto');
    const reports = t('Rapports', 'Berichte', 'Rapporti');
    const reportView = document.body.dataset.view === 'reports';

    function reportURL(year, query) {
        const q = new URLSearchParams();
        if (year) q.set('year', year);
        if (query) q.set('q', query);
        return 'reports' + suffix + '.html' + (q.size ? '?' + q : '');
    }

    // Keep the document, its excerpt and the page number in the same language.
    function reportCard(row, audits) {
        const v = row.versions[lang];
        const edition = [lang, 'fr', 'de', 'it'].find(l => row.versions[l]?.passages?.length);
        const [first, ...more] = row.versions[edition].passages;
        const language = {
            fr: t('en français','auf Französisch','in francese'),
            de: t('en allemand','auf Deutsch','in tedesco'),
            it: t('en italien','auf Italienisch','in italiano')
        }[edition];
        const label = report + (edition === lang ? '' : ' ' + language);
        function passage(x) {
            const page = new URL(x.url).hash.match(/^#page=([1-9]\d*)$/)[1];
            const volume = x.vol ? ' · ' + t('vol.', 'Bd.', 'vol.') + ' ' + x.vol : '';
            const links = [external(x.url, pageLinkLabel(label + volume, page))];
            for (const id of x.businesses) {
                const name = x.businesses.length === 1 ? 'Curia Vista' : 'Curia Vista ' + id;
                links.push(external(parliament(id), name));
            }
            for (const id of x.audits) {
                if (audits[id]) links.push(external(audits[id], t('Audit ', 'Prüfung ', 'Verifica ') + auditNumbers.format(id)));
            }
            const quote = esc(auditNumbers.text(x.quote)).replace(/Contrôle fédéral des finances|Eidg(?:enössische[nsrm]?|\.) Finanzkontrolle|Controllo federale delle finanze|\b(?:CDF|EFK)\b/gi, '<mark>$&</mark>');
            const context = edition === lang ? x.note : label;
            return `${context ? `<p class="report-note">${esc(auditNumbers.text(context))}</p>` : ''}
                <blockquote lang="${edition}">${quote}</blockquote>
                <div class="links">${links.join(' ')}</div>`;
        }
        return `<article class="card">
            <div class="card-header">
                <span class="card-id">${esc(v.reference)}</span>
                <span class="badge badge-type report-badge">${report}</span>
            </div>
            <h3 class="card-title">${external(first.url, auditNumbers.text(v.title))}</h3>
            <div class="card-meta"><span>🏛️ ${council}</span>
                <time datetime="${esc(row.date)}">${date(row.date)}</time><span>${esc(v.source)}</span>
            </div>
            ${passage(first)}
            ${more.length ? `<details class="more-passages"><summary>${t('Autres passages','Weitere Textstellen','Altri passaggi')} (${more.length})</summary>${more.map(passage).join('')}</details>` : ''}
        </article>`;
    }

    function reportSearch(row) {
        return [date(row.date), ...Object.values(row.versions).flatMap(v =>
            [v.title, v.reference, v.source, ...(v.passages || []).flatMap(x =>
                [x.note, x.quote, ...x.businesses, ...x.audits, ...x.audits.map(auditNumbers.format)])])].join(' ');
    }

    function showList(data, yearOptions, initialYear, period) {
        // The Fedlex inventory and dossier statuses use independent ISO dates.
        const updated = data.statusAsOf > data.asOf ? data.statusAsOf : data.asOf;
        const placeholder = reportView ? t('Titre, extrait, objet ou audit…',
            'Titel, Auszug, Geschäft oder Prüfung…', 'Titolo, estratto, oggetto o verifica…') : t('Titre, extrait, n° de message, audit ou motion…',
            'Titel, Auszug, Geschäftsnummer, Prüfung oder Motion…',
            'Titolo, estratto, numero del messaggio, verifica o mozione…');
        const reset = t('Réinitialiser','Zurücksetzen','Ripristina');
        // Curia Vista topic IDs stay the same when the user switches language.
        const topics = new Map((data.messages || []).flatMap(row => Object.entries(row.topics || {})));
        const topicOptions = option('', t('Tous les domaines', 'Alle Themen', 'Tutte le tematiche'))
            + [...topics].sort(([,a],[,b]) => a[lang].localeCompare(b[lang], lang + '-CH'))
                .map(([id, labels]) => option(id, labels[lang])).join('');
        const statuses = new Map((data.messages || []).map(row => [statusOf(row), row.versions[lang].status]));
        const statusOptions = option('', t('Tous les états', 'Alle Beratungsstände', 'Tutti gli stati'))
            + [...new Set([...shortStatuses.keys(), ...statuses.keys()])]
                .filter(key => key && statuses.has(key))
                .map(key => option(key, shortStatuses.get(key) || statuses.get(key))).join('');
        main.innerHTML = `<section class="search-section">
            <h2>${heading}</h2>
            <p class="intro">${t('Mentions du Contrôle fédéral des finances',
                'Erwähnungen der Eidgenössischen Finanzkontrolle',
                'Menzioni del Controllo federale delle finanze')} · ${period}</p>
            <div class="search-box">
                <input id="query" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off">
                <button class="btn-clear" id="clear" aria-label="${t('Effacer','Löschen','Cancella')}">×</button>
            </div>
            <div class="filters list-controls">
                <select id="year" aria-label="${t('Année','Jahr','Anno')}">${yearOptions}</select>
                ${reportView ? '' : `<select id="status" aria-label="${statusLabel}">${statusOptions}</select>
                <select id="topic" aria-label="${topicLabel}">${topicOptions}</select>`}
                <button id="reset" class="quiet">↻ ${reset}</button>
            </div>
        </section>
        <section class="results-section" aria-labelledby="resultsCount">
            <div class="results-header">
                <span id="resultsCount" tabindex="-1" role="status"></span>
                <span class="status-date">${t('Mise à jour:', 'Aktualisiert:', 'Aggiornamento:')} ${date(updated)}</span>
                <button id="sort" class="btn-sort"></button>
            </div>
            <div id="results" class="results-grid"></div>
            <div id="pager"></div>
        </section>
        ${reportView ? '' : `<p class="hint period">${t('Relevé du','Stand','Rilevamento del')} ${date(data.asOf)} · Fedlex</p>`}`;
        const input = byId('query'), year = byId('year'), status = byId('status'), topic = byId('topic');
        input.value = params.get('q') || '';
        year.value = initialYear;
        if (status && statuses.has(params.get('status'))) status.value = params.get('status');
        if (topic && topics.has(params.get('topic'))) topic.value = params.get('topic');
        let asc = params.get('sort') === 'asc';
        let page = Math.max(1, parseInt(params.get('page'), 10) || 1);
        // Keep searches valid across language switches.
        const index = reportView
            ? data.reports.map(row => ({row, text: fold(auditNumbers.searchable(reportSearch(row)))}))
            : data.messages.map(row => ({
            row, text: fold(auditNumbers.searchable([row.id, date(row.date), ...row.audits.flatMap(a => [a.number, auditNumbers.format(a.number)]),
                ...Object.values(row.topics || {}).flatMap(labels => Object.values(labels)),
                ...row.motions.map(m => m.number), ...Object.values(row.versions)
                    .flatMap(v => [v.title, v.reference, v.excerpt, v.status])].join(' ')))
        }));
        function draw() {
            const words = fold(input.value.trim()).split(/\s+/);
            const rows = index.filter(({row, text}) =>
                (!year.value || yearOf(row) === year.value)
                && (!status?.value || statusOf(row) === status.value)
                && (!topic?.value || row.topics?.[topic.value])
                && words.every(w => text.includes(w))).map(x => x.row);
            if (asc) rows.reverse();
            const pages = Math.ceil(rows.length / pageSize);
            page = Math.min(page, pages || 1);
            byId('sort').textContent = asc ? '↑ ' + t('Plus anciens','Älteste','Meno recenti')
                : '↓ ' + t('Plus récents','Neueste','Più recenti');
            const label = reportView ? (rows.length === 1 ? report : reports)
                : (rows.length === 1 ? message : messages);
            byId('resultsCount').textContent = rows.length + ' ' + (lang === 'de' ? label : label.toLowerCase());
            byId('results').innerHTML = rows.length
                ? rows.slice((page - 1) * pageSize, page * pageSize).map(reportView ? row => reportCard(row, data.audits) : row => card(row, data.fedlexLedger)).join('')
                : `<p class="empty-state">${reportView ? t('Aucun rapport trouvé.', 'Kein Bericht gefunden.', 'Nessun rapporto trovato.') : t('Aucun message trouvé.','Keine Botschaft gefunden.','Nessun messaggio trovato.')}</p>`;
            byId('pager').innerHTML = pages <= 1 ? '' : `<div class="pagination">
                <button id="prev" ${page === 1 ? 'disabled' : ''}>← ${t('Précédent','Zurück','Indietro')}</button>
                <span>${page} / ${pages}</span>
                <button id="next" ${page === pages ? 'disabled' : ''}>${t('Suivant','Weiter','Avanti')} →</button>
            </div>`;
            saveState({q: input.value, year: year.value, status: status?.value, topic: topic?.value,
                sort: asc ? 'asc' : '', page: page > 1 ? page : ''});
        }
        function refresh() { page = 1; draw(); }
        byId('pager').onclick = event => {
            if (!event.target.matches('button')) return;
            page += event.target.id === 'next' ? 1 : -1;
            draw();
            byId('resultsCount').focus();
            byId('resultsCount').scrollIntoView({block: 'start'});
        };
        input.oninput = year.onchange = refresh;
        if (!reportView) status.onchange = topic.onchange = refresh;
        byId('clear').onclick = () => { input.value = ''; input.focus(); refresh(); };
        byId('reset').onclick = () => {
            input.value = year.value = '';
            if (!reportView) status.value = topic.value = '';
            asc = false;
            refresh();
        };
        byId('sort').onclick = () => { asc = !asc; refresh(); };
        draw();
    }

    function renderTopics(rows, year) {
        const limit = 6;
        // Each Curia Vista ID occurs at most once per message, even with three translations.
        const topics = new Map();
        let multiple = 0;
        for (const row of rows) {
            const entries = Object.entries(row.topics || {});
            if (entries.length > 1) multiple++;
            for (const [id, labels] of entries) {
                if (!topics.has(id)) topics.set(id, {id, label: labels[lang], count: 0});
                topics.get(id).count++;
            }
        }
        const ranked = [...topics.values()].sort((a, b) =>
            b.count - a.count || a.label.localeCompare(b.label, lang + '-CH'));
        const chart = byId('topicChart');
        const note = byId('topicNote');
        const toggle = byId('topicToggle');
        const extra = byId('extraTopics');
        const total = ranked.length;
        byId('topicControls').hidden = total <= limit;
        note.hidden = !total;
        extra.replaceChildren();
        if (!ranked.length) {
            chart.textContent = t('Aucun domaine pour cette période.', 'Keine Themen für diesen Zeitraum.',
                'Nessuna tematica per questo periodo.');
            return;
        }
        const n = rows.length;
        note.textContent = n === 1 ? t('Un seul message pour cette période.',
            'Eine Botschaft in diesem Zeitraum.', 'Un solo messaggio in questo periodo.') : t(
            `Sur les ${n} messages mentionnant le CDF, ${multiple} ${multiple === 1 ? 'traite' : 'traitent'} de plusieurs domaines.`,
            `Von ${n} Botschaften mit Erwähnung der EFK ${multiple === 1 ? 'behandelt eine' : 'behandeln ' + multiple} mehrere Themen.`,
            `Dei ${n} messaggi che menzionano il CDF, ${multiple === 1 ? 'uno tratta' : multiple + ' trattano'} più tematiche.`);
        function topicRow({id, label, count}) {
            const proportion = pct(count, rows.length);
            return `<a class="topic-row" href="${esc(listURL(year, id))}">
                <span class="topic-name">${esc(label)}</span>
                <strong class="topic-count">${count}</strong>
                <span class="topic-share">${proportion}</span>
                <span aria-hidden="true" class="topic-arrow">›</span>
                <span class="topic-track" aria-hidden="true"><span class="topic-bar" style="width:${100 * count / n}%"></span></span>
            </a>`;
        }
        chart.innerHTML = ranked.slice(0, limit).map(topicRow).join('');
        extra.innerHTML = ranked.slice(limit).map(topicRow).join('');
        function expand(open) {
            extra.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open
                ? t(`Afficher les ${limit} premiers ↑`, `Nur die ersten ${limit} anzeigen ↑`, `Mostra solo le prime ${limit} ↑`)
                : t(`Voir les ${total} domaines ↓`, `Alle ${total} Themen anzeigen ↓`, `Mostra tutte le ${total} tematiche ↓`);
            byId('topicProgress').textContent = [open ? total : limit, t('sur', 'von', 'su'), total].join(' ');
        }
        expand(false);
        toggle.onclick = event => {
            expand(extra.hidden);
            if (extra.hidden) byId('topicTitle').scrollIntoView({block: 'nearest'});
            else if (event.detail === 0) extra.firstElementChild.focus();
        };
    }

    function tile(value, label, href) {
        const inner = `<span class="summary-number">${value}</span><span class="summary-label">${label}</span>`;
        return href ? `<a class="summary-card" href="${esc(href)}">${inner}</a>`
            : `<div class="summary-card">${inner}</div>`;
    }

    function renderReportStats(rows, year) {
        const objects = new Set(), audits = new Set();
        let linked = 0;
        for (const row of rows) {
            // The same reference can occur in several passages and language editions.
            const passages = Object.values(row.versions).flatMap(v => v.passages || []);
            if (passages.some(p => p.businesses.length)) linked++;
            for (const p of passages) {
                p.businesses.forEach(id => objects.add(id));
                p.audits.forEach(id => audits.add(auditNumbers.format(id)));
            }
        }
        byId('reportSummary').innerHTML =
            tile(rows.length, t('Rapports mentionnant le CDF','Berichte mit Erwähnung der EFK','Rapporti che citano il CDF'),
                rows.length ? reportURL(year) : null)
            + tile(linked, t('Rapports liés à un objet','Berichte mit Bezug zu einem Geschäft','Rapporti collegati a un oggetto'))
            + tile(objects.size, t('Objets parlementaires distincts','Verschiedene parlamentarische Geschäfte','Oggetti parlamentari distinti'))
            + tile(audits.size, t('N° d’audit distincts','Verschiedene Prüfungsnummern','Numeri di verifica distinti'));

        function references(ids, title) {
            if (!ids.size) return '';
            const links = [...ids].sort().reverse().map(id =>
                `<a href="${esc(reportURL(year, id))}">${esc(id)}</a>`);
            return `<details><summary>${title}</summary><p class="links">${links.join(' ')}</p></details>`;
        }
        byId('reportReferences').innerHTML =
            references(objects, t('Rapports par objet parlementaire','Berichte nach parlamentarischem Geschäft','Rapporti per oggetto parlamentare'))
            + references(audits, t('Rapports par audit','Berichte nach Prüfung','Rapporti per verifica'));
    }

    function showStats(data, yearOptions, initialYear, period, inventory) {
        const share = t('Part des messages','Anteil der Botschaften','Quota dei messaggi');
        const count = t('Nombre de messages','Anzahl Botschaften','Numero di messaggi');
        const withMention = t('Messages mentionnant le CDF','Botschaften mit Erwähnung der EFK','Messaggi che menzionano il CDF');
        const read = t('Messages analysés','Untersuchte Botschaften','Messaggi analizzati');
        const annual = Object.entries(data.reviewedByYear).sort().map(([year, total]) => ({
            reports: inventory?.reports.filter(r => yearOf(r) === year).length,
            year, total, n: data.messages.filter(r => yearOf(r) === year).length
        }));
        main.innerHTML = `<section class="global-summary">
            <h2>${heading}</h2>
            <p class="intro">${t('Mentions du CDF','Erwähnungen der EFK','Menzioni del CDF')} · ${period}</p>
            <div class="filters period">
                <label>${t('Période','Zeitraum','Periodo')} <select id="year">${yearOptions}</select></label>
            </div>
            ${inventory ? `<div id="combined" class="summary-cards" aria-live="polite"></div>`
                : `<p role="alert">${t('Rapports indisponibles.', 'Berichte nicht verfügbar.', 'Rapporti non disponibili.')}</p>`}
        </section>
        ${inventory ? `<section class="stat-card">
            <h3>${t('Messages et rapports par année','Botschaften und Berichte nach Jahr','Messaggi e rapporti per anno')}</h3>
            <div class="legend">${messages}<span>${reports}</span></div>
            <div id="comparison"></div>
            <p class="hint">${t('Sélectionnez une année pour filtrer les deux séries. Chaque document compte une fois.',
                'Wählen Sie ein Jahr für beide Reihen. Jedes Dokument zählt einmal.',
                'Seleziona un anno per entrambe le serie. Ogni documento viene contato una sola volta.')}</p>
        </section>` : ''}
        <section class="stat-card">
            <h3>${messages}</h3>
            <div id="summary" class="summary-cards" aria-live="polite"></div>
        </section>
        ${inventory ? `<section class="stat-card" aria-labelledby="reportTitle">
            <h3 id="reportTitle">${reports}</h3>
            <div id="reportSummary" class="summary-cards" aria-live="polite"></div>
            <div id="reportReferences"></div>
        </section>` : ''}
        <section class="stat-card">
            <div class="chart-title">
                <h3>${t('Évolution annuelle des messages','Botschaften nach Jahr','Messaggi per anno')}</h3>
                <div class="filters"><select id="metric" aria-label="${t('Indicateur','Kennzahl','Indicatore')}">
                    ${option('count',count)}${option('share',share)}
                </select></div>
            </div>
            <div class="bars" id="years"></div>
            <p class="hint">${t('Choisissez une barre pour lire les messages de l’année.',
                'Balken auswählen, um die Botschaften des Jahres zu lesen.',
                'Seleziona una barra per leggere i messaggi dell’anno.')}</p>
        </section>
        <section class="stat-card">
            <h3 id="breakdownTitle"></h3>
            <div class="breakdown" id="breakdown"></div>
            <p id="related" class="links"></p>
        </section>
        <section class="stat-card" aria-labelledby="topicTitle">
            <div class="chart-title">
                <h3 id="topicTitle">${t('Messages par domaine','Botschaften nach Themen','Messaggi per tematica')}</h3>
                <div class="filters">
                    <label>${t('Année','Jahr','Anno')} <select id="topicYear">${yearOptions}</select></label>
                </div>
            </div>
            <p id="topicNote" class="hint topic-note"></p>
            <div id="topicChart"></div>
            <div id="extraTopics" hidden></div>
            <div id="topicControls" hidden>
                <button type="button" id="topicToggle" aria-expanded="false" aria-controls="extraTopics"></button>
                <span id="topicProgress" role="status"></span>
            </div>
        </section>
        <details class="stat-card">
            <summary>${t('Sources et méthode','Quellen und Methode','Fonti e metodo')}</summary>
            <p class="hint">${t(
                'Les messages de la Feuille fédérale sont regroupés par date du message. Recherche dans les textes français et contrôle des résultats en allemand et en italien. Chaque message compte une fois. Les simples renvois et les rapports annuels sont exclus du décompte des messages.',
                'Die Botschaften im Bundesblatt sind nach ihrem Datum gruppiert. Die Treffer der französischen Volltextsuche wurden auf Deutsch und Italienisch überprüft. Jede Botschaft zählt einmal. Jahresberichte und reine Verweise zählen nicht als Botschaften.',
                'I messaggi del Foglio federale sono raggruppati per data del messaggio. I risultati della ricerca nei testi francesi sono stati verificati in tedesco e italiano. Ogni messaggio conta una volta. I rapporti annuali e i semplici rimandi non rientrano nel conteggio dei messaggi.')}</p>
            <p class="hint">${t(
                'La part correspond aux messages mentionnant le CDF divisés par les messages analysés. Les numéros d’audit sont comptés une seule fois par période. Les travaux sans numéro et les motions constituent une sélection vérifiée.',
                'Der Anteil bezieht sich auf alle untersuchten Botschaften. Jede Prüfungsnummer zählt pro Zeitraum nur einmal. Arbeiten ohne Nummer und Motionen bilden eine geprüfte Auswahl.',
                'La quota è calcolata sul totale dei messaggi analizzati. Ogni numero di verifica conta una sola volta per periodo. I lavori senza numero e le mozioni costituiscono una selezione verificata.')}</p>
            <p class="hint">${t(
                'Les rapports sont classés par année de publication. Chaque recueil ou rapport compte une fois, même avec plusieurs traductions ou citations. La couverture hors Fedlex reste partielle. Le pourcentage ci-dessus concerne uniquement les messages.',
                'Berichte werden nach Erscheinungsjahr gezählt. Sammelbände, Übersetzungen und mehrere Fundstellen zählen je Bericht nur einmal. Ausserhalb von Fedlex ist die Erhebung unvollständig. Die Prozentangabe betrifft nur Botschaften.',
                'I rapporti sono raggruppati per anno di pubblicazione. Ogni raccolta annuale o rapporto conta una sola volta, anche con più traduzioni o citazioni. La copertura al di fuori di Fedlex è parziale. La percentuale riguarda solo i messaggi.')}</p>
            <p class="hint">Fedlex · ${date(data.asOf)} · ${data.excludedNotices} ${t('renvois exclus','Verweise ausgeschlossen','rimandi esclusi')}</p>
        </details>`;
        const year = byId('year'), topicYear = byId('topicYear'), metric = byId('metric');
        year.value = initialYear;
        if (params.get('metric') === 'share') metric.value = 'share';
        if (inventory) {
            const peak = Math.max(1, ...annual.flatMap(a => [a.n, a.reports]));
            const bar = n => `<i style="height:${n / peak * 130}px"><b>${n}</b></i>`;
            byId('comparison').innerHTML = annual.map(a => `<button type="button" data-year="${a.year}"
                aria-label="${a.year}, ${messages} ${a.n}, ${reports} ${a.reports}">
                <span>${bar(a.n)}${bar(a.reports)}</span>${a.year}</button>`).join('');
            byId('comparison').onclick = event => {
                const selected = event.target.closest('button')?.dataset.year;
                if (!selected) return;
                year.value = year.value === selected ? '' : selected;
                render();
            };
        }
        let renderedYear;
        function render() {
            const y = year.value;
            const rows = data.messages.filter(r => !y || yearOf(r) === y);
            if (inventory) {
                const selectedReports = inventory.reports.filter(r => !y || yearOf(r) === y);
                if (renderedYear !== y) renderReportStats(selectedReports, y);
                const n = selectedReports.length;
                const counter = (count, label, url) => `<a class="summary-card" href="${url}">
                    <span class="summary-number">${count}</span><span class="summary-label">${label} ›</span></a>`;
                byId('combined').innerHTML = counter(rows.length, messages, listURL(y)) + counter(n, reports, reportURL(y))
                    + `<div class="summary-card"><span class="summary-number">${rows.length+n}</span>
                        <span class="summary-label">${t('Documents','Dokumente','Documenti')}</span></div>`;
                byId('comparison').querySelectorAll('button').forEach(b =>
                    b.setAttribute('aria-pressed', String(b.dataset.year === y)));
            }
            if (renderedYear !== y) {
                renderedYear = y;
                topicYear.value = y;
                renderTopics(rows, y);
            }
            const total = y ? data.reviewedByYear[y] : annual.reduce((sum, a) => sum + a.total, 0);
            const audits = new Set(rows.flatMap(r => r.audits.map(a => a.number)));
            byId('summary').innerHTML = tile(total, read) + tile(rows.length, withMention, listURL(y))
                + tile(pct(rows.length, total), share) + tile(audits.size, t('N° d’audit distincts',
                    'Verschiedene Prüfungsnummern','Numeri di verifica distinti'));

            const asShare = metric.value === 'share';
            const value = a => asShare && a.total ? a.n / a.total : a.n;
            const max = Math.max(...annual.map(value), .01);
            byId('years').innerHTML = annual.map(a => {
                const proportion = pct(a.n, a.total);
                const label = a.year + ' · ' + a.n + ' / ' + a.total + ' (' + proportion + ')';
                return `<a class="bar${a.year === y ? ' selected' : ''}" href="${listURL(a.year)}"
                    title="${label}" aria-label="${label}">
                    <strong>${asShare ? proportion : a.n}</strong>
                    <i style="--size:${value(a) / max * 100}%" aria-hidden="true"></i>
                    <span>${a.year}</span></a>`;
            }).join('');
            byId('breakdownTitle').textContent = t('Répartition des messages','Aufteilung der Botschaften',
                'Ripartizione dei messaggi') + ' · ' + (y || period);
            byId('breakdown').innerHTML = ['audit','otherWork','mention'].map(type => {
                const n = rows.filter(r => matches(r,type)).length;
                return `<div><span>${categories[type]}</span>
                    <b>${n} / ${rows.length}</b><meter aria-hidden="true" max="${rows.length || 1}" value="${n}"></meter></div>`;
            }).join('');
            byId('related').innerHTML = ['work','motion'].map(type =>
                `<span>${categories[type]} (${rows.filter(r => matches(r,type)).length})</span>`
            ).join('');
            saveState({year:y, metric: asShare ? 'share' : ''});
        }
        year.onchange = metric.onchange = render;
        topicYear.onchange = () => { year.value = topicYear.value; render(); };
        render();
    }

    async function load(path) {
        const response = await fetch(path);
        if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
        return response.json();
    }

    async function start() {
        try {
            const data = await load(reportView ? 'council_reports.json' : 'council_data.json');
            const inventory = stats ? await load('council_reports.json').catch(error => {
                console.error(error);
                return null;
            }) : null;
            // A report may be the first document of a new calendar year.
            if (stats && inventory) {
                for (const row of inventory.reports) data.reviewedByYear[yearOf(row)] ??= 0;
            }
            const years = reportView ? [...new Set(data.reports.map(yearOf))].sort().reverse()
                : Object.keys(data.reviewedByYear).sort().reverse();
            const period = years.at(-1) + '–' + years[0];
            const year = years.includes(params.get('year')) ? params.get('year') : '';
            const yearOptions = option('',allYears) + years.map(y => option(y,y)).join('');
            (data.messages || data.reports).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
            (stats ? showStats : showList)(data, yearOptions, year, period, inventory);
        } catch (error) {
            console.error('Council data', error);
            main.innerHTML = `<section class="search-section" role="alert">
                <h2>${heading}</h2><p>${t('Chargement impossible.','Laden fehlgeschlagen.','Caricamento non riuscito.')}</p>
                <button class="quiet">${t('Réessayer','Erneut versuchen','Riprova')}</button></section>`;
            main.querySelector('button').onclick = start;
        }
    }
    start();
})();
