// Format audit references for display only. Keep lookup keys, URLs and source data intact.
const auditNumbers = (() => {
    const format = id => String(id).replace(/^(\d{2})(\d{3})$/, '$1.$2');

    // A five-digit value alone may be a tender, a date with a footnote, or another identifier.
    const reference = /\b((?:CDF|EFK|SFAO|CFF|PA|audit|Prüfung|verifica)[\s:–—-]*(?:(?:n[°º]|nr\.)\s*)?)(\d{5})\b/gi;
    const report = /\b(Bericht\s+)(\d{5})(?=\s+der Eidgenössischen Finanzkontrolle\b)/gi;
    const replace = (_, prefix, id) => prefix + format(id);
    const text = value => value.replace(reference, replace).replace(report, replace);

    function searchable(value, id) {
        const formatted = text(value);
        const alias = formatted === value ? '' : ' ' + formatted;
        return value + alias + (id ? ' ' + id + ' ' + format(id) : '');
    }
    return {format, text, searchable};
})();
