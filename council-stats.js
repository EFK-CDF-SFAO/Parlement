// Federal Council statistics. Both tabs use the same inclusive range.
(() => {
    'use strict';
    const lang = document.documentElement.lang;
    const t = (fr, de, it) => ({ fr, de, it })[lang];
    const $ = (id) => document.getElementById(id);
    const esc = (v) =>
        String(v ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;');
    const num = auditNumbers.format;
    const when = (s) => s?.split('-').reverse().join('.') || '—';
    const pct = (n, d) =>
        d ? ((100 * n) / d).toLocaleString(lang, { maximumFractionDigits: 1 }) + ' %' : '—';
    const union = (rows, k) => [...new Set(rows.flatMap((x) => x[k]))];
    const messages = t('Messages', 'Botschaften', 'Messaggi'),
        reports = t('Rapports', 'Berichte', 'Rapporti');
    const auditLabel = t('Audit', 'Prüfung', 'Verifica');
    const editions = {
        fr: t('en français', 'auf Französisch', 'in francese'),
        de: t('en allemand', 'auf Deutsch', 'in tedesco'),
        it: t('en italien', 'auf Italienisch', 'in italiano'),
    };
    const labelForReport = (n) =>
        n + ' ' + (n === 1 ? t('rapport', 'Bericht', 'rapporto') : t('rapports', 'Berichte', 'rapporti'));
    const dialog = document.querySelector('dialog');
    const params = new URLSearchParams(location.search);
    const retry = t('Réessayer', 'Erneut versuchen', 'Riprova');
    function showError(message) {
        $('loading').className = 'box error';
        $('loading').innerHTML = esc(message) + ' <button>' + retry + '</button>';
        $('loading').querySelector('button').onclick = () => location.reload();
    }
    async function load(path, key) {
        const response = await fetch(path, { cache: 'no-cache' });
        if (!response.ok) throw Error(path + ' HTTP ' + response.status);
        const data = await response.json();
        if (!Array.isArray(data[key]) || !data[key].length) throw Error(path);
        return data;
    }
    async function start() {
        // If one feed is unavailable, keep the other usable without implying a zero count.
        const [msg, rep] = await Promise.allSettled([
            load('council_data.json', 'messages'),
            load('council_reports.json', 'reports'),
        ]);
        const m = msg.value,
            r = rep.value;
        if (!m && !r) throw Error('No data');
        if (!r || !m)
            showError(
                (m ? reports : messages) +
                    ' · ' +
                    t('Données indisponibles', 'Daten nicht verfügbar', 'Dati non disponibili'),
            );
        else $('loading').hidden = true;
        $('messages').disabled = !m;
        $('reports').disabled = !r;
        const totals = m?.reviewedByYear || {};
        const msgRows = (m?.messages || []).map((row) => {
            const v = row.versions[lang];
            return {
                id: row.id,
                date: row.date,
                title: v.title,
                ref: v.reference,
                state: v.status,
                open: row.versions.fr.status !== 'Liquidé',
                topics: Object.values(row.topics || {})
                    .map((topic) => topic[lang])
                    .filter(Boolean),
                audits: row.audits.map((a) => a.number),
                auditLinks: Object.fromEntries(row.audits.map((a) => [a.number, a.urls?.[lang] || a.url])),
                pages: [{ url: v.pdf + '#page=' + v.page, quote: v.excerpt, edition: lang }],
            };
        });
        const reportRows = (r?.reports || []).map((row) => {
            const v = row.versions[lang];
            const pages = [...new Set([lang, 'fr', 'de', 'it'])].flatMap((edition) =>
                (row.versions[edition]?.passages || []).map((p) => ({ ...p, edition })),
            );
            // Count the document once, even if references differ across language editions.
            return {
                id: row.id,
                date: row.date,
                title: v.title,
                ref: v.reference,
                objects: union(pages, 'businesses'),
                audits: union(pages, 'audits'),
                pages,
                auditLinks: r.audits || {},
            };
        });
        for (const rows of [msgRows, reportRows])
            rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        const years = [
            ...new Set([
                ...Object.keys(totals),
                ...[...msgRows, ...reportRows].map((x) => x.date.slice(0, 4)),
            ]),
        ]
            .filter((y) => /^\d{4}$/.test(y))
            .sort();
        let report = !m || (!!r && (params.get('tab') === 'reports' || location.hash === '#rapports'));
        const series = {};
        for (const y of years)
            series[y] = [msgRows, reportRows].map((rows) => rows.filter((x) => x.date.startsWith(y)).length);
        $('chart').style.setProperty('--year-count', years.length);
        $('chart').style.setProperty('--mobile-count', Math.ceil(years.length / 2));
        if (params.get('metric') === 'share') $('metric').value = 'pct';
        let handlers = [];
        // Short display captions. New entries fall back to the full title of the source document.
        const subjects = {
            15.4112: t(
                'Périmètre de surveillance du CDF',
                'Umfang der Finanzaufsicht der EFK',
                'Ambito della vigilanza del CDF',
            ),
            19.3414: t(
                'Restitution d’avoirs illicites',
                'Rückerstattung unrechtmässig erworbener Vermögenswerte',
                'Restituzione di valori patrimoniali di provenienza illecita',
            ),
            16.4011: t(
                'Gestion nationale des données',
                'Nationale Datenbewirtschaftung',
                'Gestione dei dati a livello nazionale',
            ),
            '17.3510': t(
                'Centre équestre national de Berne',
                'Nationales Pferdezentrum Bern',
                'Centro equestre nazionale di Berna',
            ),
        };
        const audits = {
            18369: t(
                'Restitution des avoirs illicites',
                'Rückerstattung unrechtmässig erworbener Vermögenswerte',
                'Restituzione di averi illeciti',
            ),
            20542: t(
                'Mobilisation du personnel pendant la pandémie',
                'Personaleinsatz während der Pandemie',
                'Mobilitazione del personale durante la pandemia',
            ),
            22613: t(
                'Usage approprié de l’imagerie médicale',
                'Angemessener Einsatz der medizinischen Bildgebung',
                'Uso appropriato della diagnostica per immagini',
            ),
            19084: t(
                'Évaluation des technologies de la santé',
                'Bewertung von Gesundheitstechnologien',
                'Valutazione delle tecnologie sanitarie',
            ),
            24618: t(
                'Suivi des recommandations sur les technologies de la santé',
                'Umsetzung der Empfehlungen zu Gesundheitstechnologien',
                'Attuazione delle raccomandazioni sulle tecnologie sanitarie',
            ),
            23493: t(
                'Approvisionnement en période de crise',
                'Versorgung in Krisenzeiten',
                'Approvvigionamento in tempi di crisi',
            ),
            23737: t(
                'Loi fédérale sur les marchés publics',
                'Bundesgesetz über das öffentliche Beschaffungswesen',
                'Legge federale sugli appalti pubblici',
            ),
            22407: t(
                'Projets d’infrastructure à l’étranger',
                'Infrastrukturprojekte im Ausland',
                'Progetti infrastrutturali all’estero',
            ),
            17476: t(
                'Gestion des risques de la Confédération',
                'Risikomanagement des Bundes',
                'Gestione dei rischi della Confederazione',
            ),
            20418: t('Stationnement de l’armée', 'Stationierung der Armee', 'Stazionamento dell’esercito'),
            17491: t(
                'Stratégie Open Government Data',
                'Open-Government-Data-Strategie',
                'Strategia Open Government Data',
            ),
            18541: t(
                'Service long dans l’armée',
                'Durchdienermodell der Armee',
                'Militari in ferma continuata',
            ),
            21535: t(
                'Achats du programme SUPERB',
                'Beschaffungen im Programm SUPERB',
                'Acquisti del programma SUPERB',
            ),
            19265: t(
                'Dossier électronique du patient',
                'Elektronisches Patientendossier',
                'Cartella informatizzata del paziente',
            ),
        };
        const short = {
            26.071: t(
                'Entreprises d’armement de la Confédération',
                'Rüstungsunternehmen des Bundes',
                'Imprese d’armamento della Confederazione',
            ),
            26.066: t('Encouragement du haut débit', 'Breitbandförderung', 'Promozione della banda larga'),
            26.064: t(
                'Soutien aux expositions nationales',
                'Unterstützung von Landesausstellungen',
                'Sostegno alle esposizioni nazionali',
            ),
            26.023: t(
                'Relations Suisse–UE · Bilatérales III',
                'Beziehungen Schweiz–EU · Bilaterale III',
                'Relazioni Svizzera–UE · Bilaterali III',
            ),
            26.029: t('Initiative pour l’inclusion', 'Inklusions-Initiative', 'Iniziativa per l’inclusione'),
            25.082: t(
                'Dossier électronique de santé',
                'Elektronisches Patientendossier',
                'Cartella informatizzata del paziente',
            ),
            25.079: t('Droit foncier rural', 'Bäuerliches Bodenrecht', 'Diritto fondiario rurale'),
            25.069: t('Loi sur les épidémies', 'Epidemiengesetz', 'Legge sulle epidemie'),
            23.062: t('Loi sur les banques', 'Bankengesetz', 'Legge sulle banche'),
        };
        const ruler = $('ruler'),
            last = years.length - 1;
        let lo = 0,
            hi = last,
            drag = null;
        const single = years.indexOf(params.get('year'));
        const from = years.indexOf(params.get('from')),
            to = years.indexOf(params.get('to'));
        if (single >= 0) lo = hi = single;
        else if (from >= 0 && to >= from) {
            lo = from;
            hi = to;
        }
        const percent = (i) => (100 * i) / (last || 1) + '%';
        const clamp = (i) => Math.min(last, Math.max(0, i));
        const included = (y) => y >= years[lo] && y <= years[hi];
        const allYears = () => lo === 0 && hi === last;
        const period = () => (lo === hi ? years[lo] : years[lo] + '–' + years[hi]);
        $('from').innerHTML = $('to').innerHTML = years
            .map((y, i) => '<option value="' + y + '">' + y + '</option>')
            .join('');
        $('ticks').innerHTML = years
            .map((y, i) => '<span class="tick" style="left:' + percent(i) + '"><span>' + y + '</span></span>')
            .join('');
        function updateRuler() {
            $('from').value = years[lo];
            $('to').value = years[hi];
            $('duration').textContent =
                lo === hi ? t('1 an', '1 Jahr', '1 anno') : hi - lo + 1 + t(' ans', ' Jahre', ' anni');
            $('reset').disabled = allYears();
            $('chosen').textContent = period();
            ruler.style.setProperty('--l', percent(lo));
            ruler.style.setProperty('--r', percent(hi));
            ruler.classList.toggle('single', lo === hi);
            for (const [id, index, min, max] of [
                ['left', lo, 0, hi],
                ['right', hi, lo, last],
            ]) {
                const el = $(id);
                el.setAttribute('aria-valuemin', years[min]);
                el.setAttribute('aria-valuemax', years[max]);
                el.setAttribute('aria-valuenow', years[index]);
            }
            Array.from($('ticks').children).forEach((tick, i) => {
                tick.classList.toggle('selected', i >= lo && i <= hi);
                tick.classList.toggle('boundary', i === lo || i === hi);
            });
        }
        function choose(a, b) {
            a = clamp(a);
            b = clamp(b);
            const nextLo = Math.min(a, b),
                nextHi = Math.max(a, b);
            if (lo === nextLo && hi === nextHi) return;
            lo = nextLo;
            hi = nextHi;
            render();
        }
        $('from').onchange = (e) => {
            const v = years.indexOf(e.target.value);
            choose(v, Math.max(v, hi));
        };
        $('to').onchange = (e) => {
            const v = years.indexOf(e.target.value);
            choose(Math.min(lo, v), v);
        };
        $('reset').onclick = () => choose(0, last);
        for (const [id, isLeft] of [
            ['left', true],
            ['right', false],
        ]) {
            $(id).onkeydown = (e) => {
                const min = isLeft ? 0 : lo,
                    max = isLeft ? hi : last,
                    value = isLeft ? lo : hi;
                const desired = {
                    ArrowLeft: value - 1,
                    ArrowDown: value - 1,
                    ArrowUp: value + 1,
                    ArrowRight: value + 1,
                    Home: min,
                    End: max,
                    PageDown: value - 3,
                    PageUp: value + 3,
                }[e.key];
                if (desired === undefined) return;
                e.preventDefault();
                const v = Math.max(min, Math.min(max, desired));
                if (isLeft) choose(v, hi);
                else choose(lo, v);
            };
        }
        function coordinate(e) {
            const r = ruler.getBoundingClientRect();
            return clamp(Math.round(((e.clientX - r.left) * last) / r.width));
        }
        ruler.onpointerdown = (e) => {
            if (!e.isPrimary || e.button !== 0 || drag) return;
            const i = coordinate(e),
                r = ruler.getBoundingClientRect();
            // Resolve a collapsed selection according to the direction of the first motion.
            const grip = e.clientY - r.top <= 43 && (i === lo || i === hi);
            drag = {
                id: e.pointerId,
                x: e.clientX,
                old: [lo, hi],
                start: i,
                anchor: grip ? (i === lo ? hi : lo) : i,
                moved: false,
            };
            ruler.setPointerCapture(e.pointerId);
            ruler.classList.add('dragging');
        };
        ruler.onpointermove = (e) => {
            if (!drag || drag.id !== e.pointerId) return;
            if (!drag.moved && Math.abs(e.clientX - drag.x) < 5) return;
            drag.moved = true;
            const v = coordinate(e);
            $('left').classList.toggle('active', v < drag.anchor);
            $('right').classList.toggle('active', v >= drag.anchor);
            choose(drag.anchor, v);
        };
        function release(e, cancel) {
            if (!drag || e.pointerId !== drag.id) return;
            const d = drag;
            drag = null;
            ruler.classList.remove('dragging');
            $('left').classList.remove('active');
            $('right').classList.remove('active');
            if (cancel) {
                choose(...d.old);
                return;
            }
            if (d.moved || Math.abs(e.clientX - d.x) >= 5) choose(d.anchor, coordinate(e));
            else choose(d.start, d.start);
            saveSelection();
        }
        ruler.onpointerup = (e) => release(e, false);
        ruler.onpointercancel = ruler.onlostpointercapture = (e) => release(e, true);

        function saveSelection() {
            // During a drag Safari can rate-limit history updates. Save only the final bounds.
            if (drag) return;
            const qs = new URLSearchParams();
            if (report) qs.set('tab', 'reports');
            if (lo === hi) qs.set('year', years[lo]);
            else if (!allYears()) {
                qs.set('from', years[lo]);
                qs.set('to', years[hi]);
            }
            if (!report && $('metric').value === 'pct') qs.set('metric', 'share');
            const query = qs.size ? '?' + qs : '';
            if (location.search !== query || location.hash) {
                try {
                    history.replaceState(null, '', location.pathname + query);
                } catch (error) {
                    console.warn('Statistics URL could not be updated', error);
                }
            }
            document.querySelectorAll('.lang-switcher a,.site-nav a.active').forEach((a) => {
                a.search = query;
            });
            document.querySelectorAll('.nav-group:last-child a:not(.active)').forEach((a) => {
                a.search = lo === hi ? '?year=' + years[lo] : '';
            });
        }
        function link(url, label) {
            if (!/^https:\/\/(?:[\w-]+\.)+admin\.ch\/|^https:\/\/www\.parlament\.ch\//.test(url))
                return esc(label);
            return (
                '<a href="' +
                esc(url) +
                '" target="_blank" rel="noopener noreferrer">' +
                esc(label) +
                ' ↗</a>'
            );
        }
        function curia(id) {
            const [y, n] = id.split('.');
            return link(
                'https://www.parlament.ch/' +
                    lang +
                    '/ratsbetrieb/suche-curia-vista/geschaeft?AffairId=20' +
                    y +
                    n.padStart(4, '0'),
                'Curia Vista ' + id,
            );
        }
        function passage(x, p) {
            const page = p.url.split('#page=')[1];
            const edition = p.edition === lang ? '' : ' · ' + editions[p.edition];
            const volume = p.vol ? ' · ' + t('vol.', 'Bd.', 'vol.') + ' ' + p.vol : '';
            const type = report
                ? t('Rapport', 'Bericht', 'Rapporto')
                : t('Message', 'Botschaft', 'Messaggio');
            const pdf = link(p.url, type + volume + edition + ' (' + t('p.', 'S.', 'pag.') + page + ')');
            const links = (report ? p.businesses : [x.id]).map(curia);
            for (const n of report ? p.audits : x.audits) {
                const url = x.auditLinks[n],
                    label = auditLabel + ' ' + num(n);
                const locale = url?.includes('/fr/') ? 'fr' : url?.includes('/it/') ? 'it' : 'de';
                links.push(
                    url
                        ? link(url, label + (locale === lang ? '' : ' · ' + editions[locale]))
                        : '<small>' + esc(label) + '</small>',
                );
            }
            return (
                '<p lang="' +
                p.edition +
                '">' +
                esc(auditNumbers.text(p.quote)) +
                '</p><div class="links">' +
                [pdf, ...links].join(' ') +
                '</div>'
            );
        }
        function openRows(title, rows, field, id) {
            $('detailTitle').textContent = title + ' · ' + period() + ' (' + rows.length + ')';
            $('list').innerHTML = rows
                .map((x) => {
                    // Prefer the requested language, then the first edition containing the selected reference.
                    const matches = x.pages.filter(
                        (p) => !report || !id || (field === 'objects' ? p.businesses : p.audits).includes(id),
                    );
                    const pages = matches.filter((p) => p.edition === matches[0]?.edition);
                    const line = [when(x.date), report ? x.ref : x.id + ' · ' + x.ref + ' · ' + x.state]
                        .map(esc)
                        .join(' · ');
                    return (
                        '<article><small>' +
                        line +
                        '</small><h3>' +
                        esc(auditNumbers.text(x.title)) +
                        '</h3>' +
                        pages.map((p) => passage(x, p)).join('') +
                        '</article>'
                    );
                })
                .join('');
            dialog.showModal();
            dialog.scrollTop = 0;
        }
        function btn(cl, html, cb) {
            const i = handlers.push(cb) - 1;
            return '<button class="' + cl + '" data-action="' + i + '">' + html + '</button>';
        }
        function kpi(n, title, detail, rows, heading = title) {
            const content =
                '<strong>' + n + '</strong><span>' + title + '</span><small>' + detail + '</small>';
            return n
                ? btn('indicator', content, () => openRows(heading, rows))
                : '<button disabled>' + content + '</button>';
        }
        function group(rows, k) {
            return union(rows, k)
                .map((id) => ({ id, docs: rows.filter((x) => x[k].includes(id)) }))
                .sort((a, b) => b.docs.length - a.docs.length);
        }
        const arrow = '<span class="arrow" aria-hidden="true">›</span>';
        function rank(items, field, labels, limit) {
            return expand(
                items,
                limit,
                ({ id, docs }) => {
                    const name = num(id),
                        title = labels[id] || docs[0].title;
                    return btn(
                        'entry',
                        '<span><em>' +
                            esc(name) +
                            '</em>' +
                            esc(auditNumbers.text(title)) +
                            '</span><b>' +
                            labelForReport(docs.length) +
                            '</b>' +
                            arrow,
                        () => openRows(name, docs, field, id),
                    );
                },
                field === 'objects'
                    ? t('objets', 'Geschäfte', 'oggetti')
                    : t('audits', 'Prüfungen', 'verifiche'),
            );
        }
        function expand(items, limit, line, noun) {
            if (!items.length)
                return (
                    '<p class="empty">' +
                    t(
                        'Aucune référence recensée pour la période choisie.',
                        'Keine Verweise im gewählten Zeitraum.',
                        'Nessun riferimento per il periodo selezionato.',
                    ) +
                    '</p>'
                );
            let html = items.slice(0, limit).map(line).join('');
            if (items.length > limit) {
                const rest = items.slice(limit).map(line).join(''),
                    n = items.length;
                const txt = t(
                    'Voir les ' + n + ' ' + noun,
                    'Alle ' + n + ' ' + noun + ' anzeigen',
                    'Mostra ' + noun + ' (' + n + ')',
                );
                html +=
                    '<div hidden>' +
                    rest +
                    '</div>' +
                    btn('more', txt + ' ↓', (b) => {
                        const target = b.previousElementSibling;
                        target.hidden = !target.hidden;
                        b.innerText = target.hidden
                            ? txt + ' ↓'
                            : t('Réduire', 'Weniger anzeigen', 'Mostra meno') + ' ↑';
                        b.setAttribute('aria-expanded', String(!target.hidden));
                        if (target.hidden) b.closest('section').scrollIntoView({ block: 'nearest' });
                        else if (b.matches(':focus-visible')) target.firstElementChild.focus();
                    });
            }
            return html;
        }
        function panel(title, hint, body) {
            return (
                '<section class="box"><h3>' +
                title +
                '</h3><p class="sub">' +
                hint +
                '</p>' +
                body +
                '</section>'
            );
        }
        function chart() {
            const share = !report && $('metric').value === 'pct';
            const annual = years.map((yr) => {
                const n = series[yr][Number(report)];
                return { yr, n, v: share ? (totals[yr] ? n / totals[yr] : 0) : n };
            });
            const max = Math.max(0.01, ...annual.map((x) => x.v));
            $('trend').textContent = report
                ? t(
                      'Rapports citant le CDF par année',
                      'Berichte mit Erwähnung der EFK pro Jahr',
                      'Rapporti che citano il CDF per anno',
                  )
                : share
                  ? t(
                        'Part des messages citant le CDF',
                        'Anteil der Botschaften mit Erwähnung der EFK',
                        'Quota dei messaggi che citano il CDF',
                    )
                  : t(
                        'Messages citant le CDF par année',
                        'Botschaften mit Erwähnung der EFK pro Jahr',
                        'Messaggi che citano il CDF per anno',
                    );
            $('metric').hidden = report;
            $('chart').innerHTML = annual
                .map(({ yr, n, v }) => {
                    const text = share ? pct(n, totals[yr]) : n;
                    const tip =
                        yr +
                        ' · ' +
                        (report ? reports : messages) +
                        ' · ' +
                        n +
                        (!report && totals[yr] ? ' / ' + totals[yr] + ' (' + pct(n, totals[yr]) + ')' : '');
                    return (
                        '<button aria-pressed="' +
                        (!allYears() && included(yr)) +
                        '" class="' +
                        (!allYears() && !included(yr) ? 'faint' : '') +
                        '" data-year="' +
                        yr +
                        '" title="' +
                        tip +
                        '" aria-label="' +
                        tip +
                        '"><b>' +
                        text +
                        '</b><i style="--ratio:' +
                        v / max +
                        '"></i><span>' +
                        yr +
                        '</span></button>'
                    );
                })
                .join('');
            $('caption').textContent = allYears()
                ? t(
                      'Sélectionnez une barre pour isoler une année.',
                      'Für ein einzelnes Jahr den Balken auswählen.',
                      'Seleziona una barra per isolare un anno.',
                  )
                : period() +
                  ' · ' +
                  t(
                      'Les autres années restent visibles pour comparaison.',
                      'Die übrigen Jahre bleiben zum Vergleich sichtbar.',
                      'Gli altri anni restano visibili per il confronto.',
                  );
        }
        const asOf = t('Données au', 'Stand', 'Dati al');
        function auditCard(rows) {
            const n = union(rows, 'audits').length,
                docs = rows.filter((x) => x.audits.length),
                k = docs.length;
            const title =
                n === 1
                    ? t('Audit distinct', 'Prüfung', 'Verifica distinta')
                    : t('Audits distincts', 'Verschiedene Prüfungen', 'Verifiche distinte');
            const label = report
                ? labelForReport(k)
                : k +
                  ' ' +
                  (k === 1
                      ? t('message', 'Botschaft', 'messaggio')
                      : t('messages', 'Botschaften', 'messaggi'));
            const detail = n
                ? t(
                      (n === 1 ? 'Cité' : 'Cités') + ' dans ' + label,
                      'Erwähnt in ' + (report && k !== 1 ? k + ' Berichten' : label),
                      (n === 1 ? 'Citata' : 'Citate') + ' in ' + label,
                  )
                : t(
                      'Aucun numéro d’audit identifié',
                      'Keine Prüfungsnummer erfasst',
                      'Nessun numero di verifica identificato',
                  );
            return kpi(
                n,
                title,
                detail,
                docs,
                (report ? reports : messages) +
                    t(' avec un numéro d’audit', ' mit Prüfungsnummer', ' con numero di verifica'),
            );
        }
        function renderMessages(rows) {
            const selected = years.slice(lo, hi + 1);
            const total = selected.every((y) => totals[y] > 0)
                ? selected.reduce((sum, y) => sum + totals[y], 0)
                : 0;
            const active = rows.filter((x) => x.open);
            const detail = total
                ? pct(rows.length, total) +
                  t(
                      ' des ' + total + ' messages examinés',
                      ' von ' + total + ' untersuchten Botschaften',
                      ' dei ' + total + ' messaggi esaminati',
                  )
                : t('Total non disponible', 'Gesamtzahl nicht verfügbar', 'Totale non disponibile');
            const dossiers = t('Dossiers encore ouverts', 'Offene Geschäfte', 'Oggetti ancora aperti');
            $('intro').textContent = t(
                'Dans quels domaines le Conseil fédéral cite-t-il le CDF et quels dossiers sont encore ouverts ?',
                'In welchen Bereichen erwähnt der Bundesrat die EFK und welche Geschäfte sind noch offen?',
                'In quali ambiti il Consiglio federale cita il CDF e quali oggetti sono ancora aperti?',
            );
            $('updated').textContent =
                asOf + ' ' + when([m.asOf, m.statusAsOf].filter(Boolean).sort().at(-1));
            $('kpis').innerHTML =
                kpi(
                    rows.length,
                    t(
                        'Messages citant le CDF',
                        'Botschaften mit Erwähnung der EFK',
                        'Messaggi che citano il CDF',
                    ),
                    detail,
                    rows,
                ) +
                kpi(
                    active.length,
                    active.length === 1
                        ? t('Dossier encore ouvert', 'Offenes Geschäft', 'Oggetto ancora aperto')
                        : dossiers,
                    t('État au', 'Stand', 'Stato al') + ' ' + when(m.statusAsOf || m.asOf),
                    active,
                ) +
                auditCard(rows);
            const topics = group(rows, 'topics');
            const lines = expand(
                topics,
                6,
                ({ id, docs }) =>
                    btn(
                        'topic',
                        '<span>' +
                            esc(id) +
                            '</span><b>' +
                            docs.length +
                            '</b>' +
                            arrow +
                            '<span class="track"><i style="width:' +
                            (100 * docs.length) / topics[0].docs.length +
                            '%"></i></span>',
                        () => openRows(id, docs),
                    ),
                t('domaines', 'Themen', 'tematiche'),
            );
            const dossier = active.length
                ? expand(
                      active,
                      4,
                      (x) =>
                          btn(
                              'entry',
                              '<span><em>' +
                                  esc(x.id) +
                                  '</em>' +
                                  esc(short[x.id] || x.title) +
                                  '<small>' +
                                  esc(x.state) +
                                  '</small></span><span></span>' +
                                  arrow,
                              () => openRows(t('Dossier ', 'Geschäft ', 'Oggetto ') + x.id, [x]),
                          ),
                      t('dossiers', 'Geschäfte', 'oggetti'),
                  )
                : '<p class="empty">' +
                  t(
                      'Aucun dossier ouvert pour cette période.',
                      'Keine offenen Geschäfte für diesen Zeitraum.',
                      'Nessun oggetto aperto per questo periodo.',
                  ) +
                  '</p>';
            $('duo').innerHTML =
                panel(
                    t('Domaines des messages', 'Themen der Botschaften', 'Tematiche dei messaggi'),
                    t(
                        'Nombre de messages par domaine Curia Vista. Un message peut relever de plusieurs domaines.',
                        'Anzahl Botschaften pro Thema in Curia Vista. Eine Botschaft kann mehrere Themen betreffen.',
                        'Numero di messaggi per tematica di Curia Vista. Un messaggio può riguardare più tematiche.',
                    ),
                    lines,
                ) +
                panel(
                    dossiers,
                    t(
                        'Classés par date du message, du plus récent au plus ancien.',
                        'Nach Datum der Botschaft, die neusten zuerst.',
                        'In ordine di data del messaggio, dal più recente al meno recente.',
                    ),
                    dossier,
                );
            $('source').textContent = t(
                'Les messages sont regroupés par date du message. Leur part correspond au nombre de messages citant le CDF divisé par le nombre de messages examinés dans la Feuille fédérale sur la même période, années de début et de fin incluses. L’état des dossiers est celui de la dernière mise à jour de Curia Vista.',
                'Massgebend ist das Datum der Botschaft. Der Anteil entspricht der Zahl der Botschaften mit Erwähnung der EFK geteilt durch die Zahl aller im selben Zeitraum im Bundesblatt untersuchten Botschaften. Anfangs- und Endjahr sind eingeschlossen. Der Stand der Geschäfte entspricht der letzten Aktualisierung von Curia Vista.',
                'I messaggi sono raggruppati per data. La quota è il numero di messaggi che citano il CDF diviso per il totale dei messaggi esaminati nel Foglio federale nello stesso periodo, inclusi il primo e l’ultimo anno. Lo stato degli oggetti corrisponde all’ultimo aggiornamento di Curia Vista.',
            );
        }
        function renderReports(rows) {
            const linked = rows.filter((x) => x.objects.length),
                objs = group(rows, 'objects'),
                refs = group(rows, 'audits');
            const n = rows.reduce((a, x) => a + x.pages.filter((p) => p.edition === 'fr').length, 0);
            $('intro').textContent = t(
                'Quels travaux du CDF sont cités dans les rapports du Conseil fédéral ?',
                'Welche Arbeiten der EFK werden in Berichten des Bundesrates erwähnt?',
                'Quali lavori del CDF sono citati nei rapporti del Consiglio federale?',
            );
            $('updated').textContent = asOf + ' ' + when(r.asOf);
            $('kpis').innerHTML =
                kpi(
                    rows.length,
                    t(
                        'Rapports citant le CDF',
                        'Berichte mit Erwähnung der EFK',
                        'Rapporti che citano il CDF',
                    ),
                    n +
                        t(
                            ' passages référencés en français',
                            ' erfasste Textstellen auf Französisch',
                            ' passaggi censiti in francese',
                        ),
                    rows,
                ) +
                kpi(
                    linked.length,
                    linked.length === 1
                        ? t(
                              'Rapport lié à un objet',
                              'Bericht mit Geschäftsbezug',
                              'Rapporto legato a un oggetto',
                          )
                        : t(
                              'Rapports liés à un objet',
                              'Berichte mit Geschäftsbezug',
                              'Rapporti legati a un oggetto',
                          ),
                    objs.length +
                        (objs.length === 1
                            ? t(
                                  ' objet parlementaire distinct',
                                  ' parlamentarisches Geschäft',
                                  ' oggetto parlamentare distinto',
                              )
                            : t(
                                  ' objets parlementaires distincts',
                                  ' verschiedene parlamentarische Geschäfte',
                                  ' oggetti parlamentari distinti',
                              )),
                    linked,
                ) +
                auditCard(rows);
            $('duo').innerHTML =
                panel(
                    t('Audits cités', 'Erwähnte Prüfungen', 'Verifiche citate'),
                    t(
                        'Ouvrir un audit pour retrouver les rapports et les passages qui le citent.',
                        'Eine Prüfung auswählen, um die Berichte und die entsprechenden Textstellen zu sehen.',
                        'Seleziona una verifica per leggere i rapporti e i passaggi che la citano.',
                    ),
                    rank(refs, 'audits', audits, 5),
                ) +
                panel(
                    t(
                        'Objets parlementaires liés',
                        'Verknüpfte parlamentarische Geschäfte',
                        'Oggetti parlamentari collegati',
                    ),
                    t(
                        'Nombre de rapports associés à chaque objet. Un rapport peut traiter plusieurs objets.',
                        'Anzahl Berichte pro Geschäft. Ein Bericht kann mehrere Geschäfte behandeln.',
                        'Numero di rapporti per oggetto. Un rapporto può trattare più oggetti.',
                    ),
                    rank(objs, 'objects', subjects, 4),
                );
            $('source').textContent = t(
                'L’inventaire recense les rapports repérés dans Fedlex et les publications de la Confédération. Le total de tous les rapports publiés est inconnu. Les objets et les numéros d’audit proviennent des passages référencés. Les intitulés courts résument les sujets.',
                'Das Verzeichnis erfasst Berichte aus Fedlex und anderen Publikationen des Bundes. Die Gesamtzahl aller veröffentlichten Berichte ist unbekannt. Die Geschäfte und Prüfungsnummern stammen aus den erfassten Textstellen. Die Kurztitel fassen die Themen zusammen.',
                'L’inventario comprende i rapporti individuati in Fedlex e nelle pubblicazioni della Confederazione. Il numero complessivo di rapporti pubblicati non è noto. Gli oggetti e i numeri di verifica provengono dai passaggi censiti. I titoli brevi riassumono i temi.',
            );
        }
        function render() {
            handlers = [];
            updateRuler();
            const rows = (report ? reportRows : msgRows).filter((x) => included(x.date.slice(0, 4)));
            document.body.classList.toggle('report', report);
            $('messages').setAttribute('aria-pressed', String(!report));
            $('reports').setAttribute('aria-pressed', String(report));
            chart();
            if (report) renderReports(rows);
            else renderMessages(rows);
            document.querySelectorAll('.more').forEach((b) => b.setAttribute('aria-expanded', 'false'));
            saveSelection();
        }
        $('messages').onclick = () => {
            report = false;
            render();
        };
        $('reports').onclick = () => {
            report = true;
            render();
        };
        $('metric').onchange = () => {
            chart();
            saveSelection();
        };
        $('chart').onclick = (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            const i = years.indexOf(b.dataset.year);
            if (lo === hi && lo === i) choose(0, last);
            else choose(i, i);
            $('chart').children[i].focus({ preventScroll: true });
        };
        document.addEventListener('click', (e) => {
            let b = e.target.closest('[data-action]');
            if (b) handlers[b.dataset.action](b);
        });
        $('close').onclick = () => dialog.close();
        dialog.addEventListener('click', (e) => {
            if (e.target !== dialog) return;
            const b = dialog.getBoundingClientRect();
            if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
                dialog.close();
        });
        render();
        $('stats').hidden = false;
    }
    start().catch((error) => {
        console.error('Council statistics', error);
        showError(t('Chargement impossible.', 'Laden fehlgeschlagen.', 'Caricamento non riuscito.'));
    });
})();
