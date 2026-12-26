// Markdown renderer for MODEL-written text, shared by every page that shows
// it (Comms chat + Docs reader, the mission page's workspace reader). Loaded
// once from base.html; plain function declarations, so callers use the same
// global names they always did.

function markdownSafeEscape(text) {
    return String(text == null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// A small, deliberate markdown renderer rather than a library.
//
// The input is written by a MODEL, so it is escaped FIRST and markdown
// is applied to the escaped text afterwards. That ordering is the
// whole security argument: handing model output to a general renderer
// and hoping it strips the dangerous parts is the wrong way round -
// here raw HTML can never survive, because it stopped being HTML
// before any rendering happened.
function renderMarkdownSafe(src) {
    let text = markdownSafeEscape(src || '');

    // Fenced code first: its contents must not be touched by anything
    // below, so it is lifted out and put back at the very end.
    const blocks = [];
    text = text.replace(/```([\s\S]*?)```/g, (m, code) => {
        blocks.push(code.replace(/^[a-zA-Z0-9_-]*\n/, ''));
        return `\u0000BLOCK${blocks.length - 1}\u0000`;
    });

    const lines = text.split('\n');
    const out = [];
    let inList = false, inTable = false;

    const closeAll = () => {
        if (inList) { out.push('</ul>'); inList = false; }
        if (inTable) { out.push('</tbody></table>'); inTable = false; }
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const heading = line.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
            closeAll();
            const level = Math.min(heading[1].length + 1, 6);
            out.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
            continue;
        }
        // A table needs its separator row to be a table at all -
        // without that check every line with a pipe in it becomes one.
        if (line.includes('|') && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1] || '')) {
            closeAll();
            const cells = splitRow(line);
            out.push('<table class="hermes-md-table"><thead><tr>'
                + cells.map(c => `<th>${inlineMarkdown(c)}</th>`).join('')
                + '</tr></thead><tbody>');
            inTable = true;
            i++;
            continue;
        }
        if (inTable && line.includes('|')) {
            out.push('<tr>' + splitRow(line).map(c => `<td>${inlineMarkdown(c)}</td>`).join('') + '</tr>');
            continue;
        }
        const item = line.match(/^\s*[-*+]\s+(.*)$/) || line.match(/^\s*\d+[.)]\s+(.*)$/);
        if (item) {
            if (inTable) { out.push('</tbody></table>'); inTable = false; }
            if (!inList) { out.push('<ul>'); inList = true; }
            out.push(`<li>${inlineMarkdown(item[1])}</li>`);
            continue;
        }
        if (!line.trim()) { closeAll(); continue; }
        closeAll();
        // A lifted-out code block is a block element: wrapping it in a
        // <p> is invalid HTML, and the browser silently closes the
        // paragraph early, leaving a stray </p> after the <pre>.
        if (/^\u0000BLOCK\d+\u0000$/.test(line.trim())) { out.push(line.trim()); continue; }
        out.push(`<p>${inlineMarkdown(line)}</p>`);
    }
    closeAll();

    let html = out.join('\n');
    html = html.replace(/\u0000BLOCK(\d+)\u0000/g, (m, n) => `<pre><code>${blocks[Number(n)]}</code></pre>`);
    return html;
}

function splitRow(line) {
    return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(c => c.trim());
}

function inlineMarkdown(text) {
    return text
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
        // Links: the href is rebuilt from the captured text, and only
        // http/https survive - a javascript: or data: URL in model
        // output must never become a clickable anchor.
        .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
                 '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
