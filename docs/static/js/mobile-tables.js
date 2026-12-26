/* Labels the cells of every table.m-stack with their column name, so the
   phone layout in style.css (one card per row, "Column: value") works for
   rows rendered later by a page's own JS too. Runs only on phone widths;
   a desktop never pays for the observer. */
(function () {
    const phone = window.matchMedia('(max-width: 768px)');

    function labelTable(table) {
        const heads = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim());
        if (!heads.length) return;
        table.querySelectorAll('tbody tr').forEach(tr => {
            let col = 0;
            for (const td of tr.cells) {
                if (!td.hasAttribute('data-label')) td.setAttribute('data-label', td.colSpan > 1 ? '' : (heads[col] || ''));
                col += td.colSpan || 1;
            }
        });
    }

    function labelAll() { document.querySelectorAll('table.m-stack').forEach(labelTable); }

    let timer = null, observer = null;
    function start() {
        if (observer || !phone.matches) return;
        labelAll();
        observer = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(labelAll, 120); });
        observer.observe(document.body, { childList: true, subtree: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    if (phone.addEventListener) phone.addEventListener('change', start);
})();
