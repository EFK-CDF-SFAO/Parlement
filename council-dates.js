// Federal Gazette publication dates belong to the Fedlex work, not to the last site update.
function councilDates(row, ledger) {
    const [message, published] = {
        fr: ['Message du', 'Publié le'],
        de: ['Botschaft vom', 'Veröffentlicht am'],
        it: ['Messaggio del', 'Pubblicato il']
    }[document.documentElement.lang];
    const valid = day => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
        Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
    const time = (label, day) => `<time datetime="${day}">${label} ${day.split('-').reverse().join('.')}</time>`;
    if (!valid(row.date)) return '';
    const key = row.versions.fr.pdf.match(/\/eli\/fga\/(\d{4}\/\d+)\//)?.[1];
    const entry = ledger?.[key];
    const dates = [time(message, row.date)];
    if (entry?.kind === 'hit' && entry.id === row.id && entry.date === row.date &&
        valid(entry.pub) && entry.pub >= row.date) {
        dates.push(time(published, entry.pub));
    }
    return dates.join(' ');
}
