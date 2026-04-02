'use strict';

// ─── Estado global ────────────────────────────────────────────────────────────
let currentComparison   = null;
let historyFilter       = 'all';
let searchDebounceTimer = null;

// ─── Inicialização ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    setupTheme();
    loadHistory();
    setupDragAndDrop();
    setupLiveCounters();
    setupModalBackdropClose();
});

// ─── Tema ─────────────────────────────────────────────────────────────────────
function setupTheme() {
    const btn   = document.getElementById('theme-toggle-btn');
    const saved = localStorage.getItem('theme') || 'light';
    applyTheme(saved, btn);

    btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next    = current === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', next);
        applyTheme(next, btn);
    });
}

function applyTheme(theme, btn) {
    document.documentElement.setAttribute('data-theme', theme);
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// ─── Abas ─────────────────────────────────────────────────────────────────────
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    const tabBtn = document.querySelector(`.tab[data-tab="${tabName}"]`);
    if (tabBtn) tabBtn.classList.add('active');

    const content = document.getElementById(tabName);
    if (content) content.classList.add('active');

    if (tabName === 'history') loadHistory();
}

// ─── Drag & Drop ──────────────────────────────────────────────────────────────
function setupDragAndDrop() {
    ['list1', 'list2'].forEach(id => {
        const ta = document.getElementById(id);
        ta.addEventListener('dragover',  e => { e.preventDefault(); ta.classList.add('drag-over'); });
        ta.addEventListener('dragleave', () => ta.classList.remove('drag-over'));
        ta.addEventListener('drop', e => {
            e.preventDefault();
            ta.classList.remove('drag-over');
            if (e.dataTransfer.files.length > 0) {
                handleFileUpload({ target: { files: e.dataTransfer.files } }, id);
            }
        });
    });
}

// ─── Contador de itens em tempo real ─────────────────────────────────────────
function setupLiveCounters() {
    ['list1', 'list2'].forEach(id => {
        const ta      = document.getElementById(id);
        const counter = document.getElementById(`counter-${id}`);
        const update  = () => {
            const count = ta.value.split('\n').map(l => l.trim()).filter(Boolean).length;
            if (counter) counter.textContent = count > 0 ? `${count} item${count !== 1 ? 's' : ''}` : '';
        };
        ta.addEventListener('input', update);
    });
}

// ─── Upload de arquivo ────────────────────────────────────────────────────────
function triggerFileUpload(listId) {
    const inputId = listId === 'list1' ? 'file1' : 'file2';
    document.getElementById(inputId).click();
}

function handleFileUpload(event, targetId) {
    const file = event.target.files[0];
    if (!file) return;

    showProgress(10);
    const reader = new FileReader();

    reader.onload = e => {
        try {
            const content = e.target.result;
            // FIX: verificação de extensão case-insensitive
            const ext = file.name.split('.').pop().toLowerCase();
            let processed = '';

            if (ext === 'json') {
                const data = JSON.parse(content);
                if (Array.isArray(data)) {
                    processed = data
                        .map(item => typeof item === 'object' ? JSON.stringify(item) : String(item))
                        .join('\n');
                } else {
                    processed = JSON.stringify(data, null, 2);
                }
            } else if (ext === 'csv') {
                processed = parseCSV(content);
            } else {
                processed = content;
            }

            document.getElementById(targetId).value = processed;
            // Atualizar contador ao carregar arquivo
            document.getElementById(targetId).dispatchEvent(new Event('input'));
            hideProgress();
            showNotification(`Arquivo "${file.name}" carregado com sucesso!`);
        } catch (err) {
            hideProgress();
            showNotification(`Erro ao processar arquivo: ${err.message}`, 'error');
        }
    };

    reader.readAsText(file, 'UTF-8');
}

// FIX: parseCSV separado e com filtragem de linhas vazias
function parseCSV(content) {
    // FIX: filtrar linhas vazias (inclusive a última após \n final)
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) return content;

    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).map(line => {
        const values = line.split(',');
        const obj = {};
        headers.forEach((h, i) => { obj[h] = (values[i] || '').trim(); });
        return JSON.stringify(obj);
    }).join('\n');
}

// ─── Progresso e notificações ─────────────────────────────────────────────────
function showProgress(percent = 10) {
    const bar  = document.getElementById('progress-bar');
    const fill = document.getElementById('progress-fill');
    bar.style.display  = 'block';
    fill.style.width   = percent + '%';
}

function hideProgress() {
    setTimeout(() => {
        const bar = document.getElementById('progress-bar');
        if (bar) bar.style.display = 'none';
    }, 500);
}

function showNotification(message, type = 'success') {
    const el       = document.createElement('div');
    el.className   = `notification ${type}`;
    el.textContent = message;
    document.body.appendChild(el);

    // Dois rAF garantem a transição CSS após inserção no DOM
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));

    setTimeout(() => {
        el.classList.remove('show');
        // FIX: checar parentNode antes de remover
        el.addEventListener('transitionend', () => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, { once: true });
    }, 3000);
}

// ─── Utilitários de texto ─────────────────────────────────────────────────────
function normalizeText(text, caseSensitive = false) {
    const t = text.trim().replace(/\s+/g, ' ');
    return caseSensitive ? t : t.toLowerCase();
}

// FIX: verificação rápida antes de tentar parsear
function isJsonString(str) {
    if (typeof str !== 'string') return false;
    const s = str.trim();
    if (s[0] !== '{' && s[0] !== '[') return false;
    try { JSON.parse(s); return true; } catch { return false; }
}

function formatJson(jsonStr) {
    try {
        return JSON.stringify(JSON.parse(jsonStr), null, 2)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    } catch {
        return 'Erro ao formatar JSON';
    }
}

// FIX: comparação de arrays usando índice, não apenas chaves (ordem importa)
function deepCompareJSON(a, b, caseSensitive = false) {
    if (a === b) return true;
    if (a == null || b == null || typeof a !== typeof b) return false;
    if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return false;
        return a.every((v, i) => deepCompareJSON(v, b[i], caseSensitive));
    }
    if (typeof a === 'object') {
        const ka = Object.keys(a);
        const kb = Object.keys(b);
        if (ka.length !== kb.length) return false;
        return ka.every(k => kb.includes(k) && deepCompareJSON(a[k], b[k], caseSensitive));
    }
    if (typeof a === 'string') {
        return caseSensitive ? a === b : a.toLowerCase() === b.toLowerCase();
    }
    return a === b;
}

function calculateJaccardIndex(set1, set2) {
    if (set1.size === 0 && set2.size === 0) return 1;
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union        = new Set([...set1, ...set2]);
    return intersection.size / union.size;
}

// ─── Componente JSON expansível ───────────────────────────────────────────────
function createJsonToggle(jsonStr) {
    const container = document.createElement('div');

    const toggle  = document.createElement('div');
    toggle.className = 'json-toggle';

    const label   = document.createElement('span');
    label.textContent = 'JSON';
    toggle.appendChild(label);

    const copyBtn = document.createElement('button');
    copyBtn.className   = 'copy-btn';
    copyBtn.textContent = 'Copiar';
    copyBtn.addEventListener('click', e => {
        e.stopPropagation();
        navigator.clipboard.writeText(jsonStr)
            .then(() => {
                copyBtn.textContent = 'Copiado!';
                setTimeout(() => { copyBtn.textContent = 'Copiar'; }, 2000);
            })
            .catch(() => showNotification('Falha ao copiar', 'error'));
    });
    toggle.appendChild(copyBtn);

    const content = document.createElement('pre');
    content.className = 'json-content';
    content.innerHTML = formatJson(jsonStr); // HTML-escapado por formatJson

    toggle.addEventListener('click', () => {
        toggle.classList.toggle('expanded');
        content.style.display = toggle.classList.contains('expanded') ? 'block' : 'none';
    });

    container.appendChild(toggle);
    container.appendChild(content);
    return container;
}

// ─── Exibir itens em uma coluna ───────────────────────────────────────────────
function displayItems(elementId, items) {
    const container = document.getElementById(elementId);
    container.innerHTML = '';

    if (!items.length) {
        container.innerHTML = '<div class="empty-message">Nenhum item encontrado</div>';
        return;
    }

    const frag = document.createDocumentFragment();
    items.forEach(item => {
        const div = document.createElement('div');
        if (isJsonString(item)) {
            div.appendChild(createJsonToggle(item));
        } else {
            div.textContent = item;
        }
        frag.appendChild(div);
    });
    container.appendChild(frag);
}

// ─── Comparação principal ─────────────────────────────────────────────────────
function compareLists() {
    const list1Text     = document.getElementById('list1').value;
    const list2Text     = document.getElementById('list2').value;
    const caseSensitive = document.getElementById('case-sensitive').checked;

    if (!list1Text.trim() || !list2Text.trim()) {
        showNotification('Por favor, preencha ambas as listas!', 'warning');
        return;
    }

    showProgress(10);

    const list1 = list1Text.split('\n').map(l => l.trim()).filter(Boolean);
    const list2 = list2Text.split('\n').map(l => l.trim()).filter(Boolean);

    showProgress(40);

    const foundItems    = [];
    const notFoundItems = [];
    const remaining     = [...list2];

    list1.forEach(item1 => {
        let idx = -1;

        if (isJsonString(item1)) {
            const j1 = JSON.parse(item1);
            idx = remaining.findIndex(
                item2 => isJsonString(item2) && deepCompareJSON(j1, JSON.parse(item2), caseSensitive)
            );
        } else {
            const n1 = normalizeText(item1, caseSensitive);
            idx = remaining.findIndex(item2 => normalizeText(item2, caseSensitive) === n1);
        }

        if (idx !== -1) {
            foundItems.push(item1);
            remaining.splice(idx, 1);
        } else {
            notFoundItems.push(item1);
        }
    });

    showProgress(80);

    const commonItems  = foundItems.length;
    const uniqueItems  = notFoundItems.length + remaining.length;
    const normSet1     = new Set(list1.map(i => normalizeText(i, caseSensitive)));
    const normSet2     = new Set(list2.map(i => normalizeText(i, caseSensitive)));
    const jaccard      = calculateJaccardIndex(normSet1, normSet2);
    const simPct       = Math.round(jaccard * 100);

    displayItems('found',           foundItems);
    displayItems('not-found',       notFoundItems);
    displayItems('list2-remaining', remaining);

    document.getElementById('found-count').textContent      = foundItems.length;
    document.getElementById('not-found-count').textContent  = notFoundItems.length;
    document.getElementById('remaining-count').textContent  = remaining.length;

    updateComparisonStats(list1.length, list2.length, commonItems, uniqueItems, jaccard);
    document.getElementById('similarity-fill').style.width  = simPct + '%';
    document.getElementById('similarity-index').textContent = simPct + '%';

    currentComparison = {
        timestamp:     new Date().toISOString(),
        list1:         list1Text,
        list2:         list2Text,
        caseSensitive,
        results: {
            found:     foundItems,
            notFound:  notFoundItems,
            remaining,
            stats: {
                list1Count:        list1.length,
                list2Count:        list2.length,
                commonItems,
                uniqueItems,
                jaccardIndex:      jaccard,
                similarityPercent: simPct,
            },
        },
    };

    showProgress(100);
    document.getElementById('results-container').style.display = 'block';
    hideProgress();
    showNotification('Comparação concluída com sucesso!');
}

function updateComparisonStats(list1Count, list2Count, commonItems, uniqueItems, jaccardIndex) {
    document.getElementById('comparison-stats').innerHTML = `
        <div class="stat-card"><div class="stat-value">${list1Count}</div><div class="stat-label">Itens Lista 1</div></div>
        <div class="stat-card"><div class="stat-value">${list2Count}</div><div class="stat-label">Itens Lista 2</div></div>
        <div class="stat-card"><div class="stat-value">${commonItems}</div><div class="stat-label">Em Ambas</div></div>
        <div class="stat-card"><div class="stat-value">${uniqueItems}</div><div class="stat-label">Únicos</div></div>
        <div class="stat-card"><div class="stat-value">${Math.round(jaccardIndex * 100)}%</div><div class="stat-label">Similaridade</div></div>
        <div class="stat-card"><div class="stat-value">${(jaccardIndex * 100).toFixed(2)}</div><div class="stat-label">Índice Jaccard</div></div>
    `;
}

// ─── NOVA: Trocar listas ──────────────────────────────────────────────────────
function swapLists() {
    const ta1 = document.getElementById('list1');
    const ta2 = document.getElementById('list2');
    [ta1.value, ta2.value] = [ta2.value, ta1.value];
    ta1.dispatchEvent(new Event('input'));
    ta2.dispatchEvent(new Event('input'));
    showNotification('Listas trocadas!');
}

// ─── NOVA: Exportar resultados como .txt ─────────────────────────────────────
function exportResults() {
    if (!currentComparison) {
        showNotification('Realize uma comparação primeiro!', 'warning');
        return;
    }

    const { found, notFound, remaining, stats } = currentComparison.results;
    const date = new Date(currentComparison.timestamp).toLocaleString('pt-BR');

    const lines = [
        'Comparador de Listas — Exportação de Resultados',
        `Data: ${date}`,
        `Lista 1: ${stats.list1Count} itens | Lista 2: ${stats.list2Count} itens`,
        `Similaridade (Jaccard): ${stats.similarityPercent}%`,
        `Case Sensitive: ${currentComparison.caseSensitive ? 'Sim' : 'Não'}`,
        '',
        `${'='.repeat(50)}`,
        `ITENS EM AMBAS AS LISTAS (${found.length})`,
        `${'='.repeat(50)}`,
        ...found,
        '',
        `${'='.repeat(50)}`,
        `APENAS NA LISTA 1 (${notFound.length})`,
        `${'='.repeat(50)}`,
        ...notFound,
        '',
        `${'='.repeat(50)}`,
        `APENAS NA LISTA 2 (${remaining.length})`,
        `${'='.repeat(50)}`,
        ...remaining,
    ];

    const blob     = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url      = URL.createObjectURL(blob);
    const anchor   = document.createElement('a');
    const datePart = new Date(currentComparison.timestamp).toISOString().slice(0, 10);
    anchor.href     = url;
    anchor.download = `comparacao_${datePart}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    showNotification('Resultados exportados!');
}

// ─── NOVA: Copiar coluna ──────────────────────────────────────────────────────
function copyColumn(colId) {
    const container = document.getElementById(colId);
    const texts     = [];

    container.querySelectorAll(':scope > div').forEach(div => {
        if (div.classList.contains('empty-message')) return;
        // JSON: lê textContent do <pre> (decodifica entidades HTML automaticamente)
        const pre = div.querySelector('pre.json-content');
        if (pre) {
            texts.push(pre.textContent.trim());
        } else {
            const t = div.textContent.trim();
            if (t) texts.push(t);
        }
    });

    if (!texts.length) { showNotification('Coluna vazia!', 'warning'); return; }

    navigator.clipboard.writeText(texts.join('\n'))
        .then(() => showNotification(`${texts.length} item(s) copiado(s)!`))
        .catch(() => showNotification('Falha ao copiar', 'error'));
}

// ─── Limpar entradas ──────────────────────────────────────────────────────────
function clearInputs() {
    ['list1', 'list2'].forEach(id => {
        document.getElementById(id).value = '';
        document.getElementById(id).dispatchEvent(new Event('input'));
    });
    document.getElementById('results-container').style.display = 'none';
    currentComparison = null;
    showNotification('Campos limpos!');
}

// ─── Modal de salvar ──────────────────────────────────────────────────────────
function saveToHistory() {
    if (!currentComparison) {
        showNotification('Realize uma comparação primeiro!', 'warning');
        return;
    }
    document.getElementById('save-modal').style.display = 'flex';
    document.getElementById('comparison-name').focus();
}

function closeSaveModal() {
    document.getElementById('save-modal').style.display = 'none';
    document.getElementById('comparison-name').value    = '';
}

// FIX: fechar modal clicando no fundo
function setupModalBackdropClose() {
    const modal = document.getElementById('save-modal');
    modal.addEventListener('click', e => {
        if (e.target === modal) closeSaveModal();
    });
}

function saveComparisonWithName() {
    const name = document.getElementById('comparison-name').value.trim();
    if (!name) {
        showNotification('Por favor, digite um nome para a comparação!', 'warning');
        return;
    }

    let history           = JSON.parse(localStorage.getItem('listComparatorHistory') || '[]');
    currentComparison.name = name;
    currentComparison.id   = Date.now().toString();
    history.unshift(currentComparison);
    if (history.length > 100) history = history.slice(0, 100);

    localStorage.setItem('listComparatorHistory', JSON.stringify(history));
    showNotification(`Comparação "${name}" salva no histórico!`);
    closeSaveModal();

    if (document.getElementById('history').classList.contains('active')) loadHistory();
}

// ─── Histórico ────────────────────────────────────────────────────────────────
function loadHistory() {
    const history   = JSON.parse(localStorage.getItem('listComparatorHistory') || '[]');
    const container = document.getElementById('history-container');

    if (!history.length) {
        container.innerHTML = '<div class="empty-message">Nenhuma comparação salva ainda</div>';
        return;
    }

    let filtered = filterHistoryByType(history);

    const term = document.getElementById('history-search').value.toLowerCase().trim();
    if (term) {
        filtered = filtered.filter(item =>
            (item.name || '').toLowerCase().includes(term) ||
            item.list1.toLowerCase().includes(term) ||
            item.list2.toLowerCase().includes(term) ||
            new Date(item.timestamp).toLocaleDateString('pt-BR').includes(term)
        );
    }

    container.innerHTML = filtered.length
        ? filtered.map(createHistoryItemHTML).join('')
        : '<div class="empty-message">Nenhum resultado encontrado para a busca</div>';
}

// FIX: const dentro de case envolto em bloco {}
function filterHistoryByType(history) {
    switch (historyFilter) {
        case 'recent': {
            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
            return history.filter(item => new Date(item.timestamp) > oneWeekAgo);
        }
        case 'high-similarity':
            return history.filter(item => item.results.stats.similarityPercent >= 70);
        case 'low-similarity':
            return history.filter(item => item.results.stats.similarityPercent < 30);
        default:
            return history;
    }
}

// FIX: escapar HTML nos nomes para prevenir XSS
function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function createHistoryItemHTML(item) {
    const date     = new Date(item.timestamp).toLocaleString('pt-BR');
    const stats    = item.results.stats;
    const safeName = escapeHTML(item.name || 'Comparação sem nome');
    const safeId   = escapeHTML(item.id);

    return `
        <div class="history-item">
            <div class="history-header">
                <div>
                    <strong>${safeName}</strong>
                    <div class="history-date">${date}</div>
                </div>
                <div class="button-group">
                    <button class="secondary-btn" onclick="loadHistoryItem('${safeId}')">📂 Carregar</button>
                    <button class="danger-btn"    onclick="deleteHistoryItem('${safeId}')">🗑️ Excluir</button>
                </div>
            </div>
            <div class="history-stats">
                <div class="history-stat"><div><strong>${stats.list1Count}</strong></div><div>Lista 1</div></div>
                <div class="history-stat"><div><strong>${stats.list2Count}</strong></div><div>Lista 2</div></div>
                <div class="history-stat"><div><strong>${stats.similarityPercent}%</strong></div><div>Similaridade</div></div>
                <div class="history-stat"><div><strong>${item.caseSensitive ? 'Sim' : 'Não'}</strong></div><div>Case Sensitive</div></div>
            </div>
            <div class="similarity-bar">
                <div class="similarity-fill" style="width: ${stats.similarityPercent}%"></div>
            </div>
        </div>`;
}

function loadHistoryItem(id) {
    const history = JSON.parse(localStorage.getItem('listComparatorHistory') || '[]');
    const item    = history.find(h => h.id === id);
    if (!item) { showNotification('Item não encontrado no histórico', 'error'); return; }

    document.getElementById('list1').value          = item.list1;
    document.getElementById('list2').value          = item.list2;
    document.getElementById('case-sensitive').checked = item.caseSensitive || false;

    // Atualizar contadores
    document.getElementById('list1').dispatchEvent(new Event('input'));
    document.getElementById('list2').dispatchEvent(new Event('input'));

    currentComparison = item;
    switchTab('comparator');

    const { found, notFound, remaining, stats } = item.results;
    displayItems('found',           found);
    displayItems('not-found',       notFound);
    displayItems('list2-remaining', remaining);

    document.getElementById('found-count').textContent      = found.length;
    document.getElementById('not-found-count').textContent  = notFound.length;
    document.getElementById('remaining-count').textContent  = remaining.length;

    updateComparisonStats(stats.list1Count, stats.list2Count, stats.commonItems, stats.uniqueItems, stats.jaccardIndex);
    document.getElementById('similarity-fill').style.width  = stats.similarityPercent + '%';
    document.getElementById('similarity-index').textContent = stats.similarityPercent + '%';
    document.getElementById('results-container').style.display = 'block';

    showNotification('Comparação carregada com sucesso!');
}

function deleteHistoryItem(id) {
    if (!confirm('Tem certeza que deseja excluir este item do histórico?')) return;
    let history = JSON.parse(localStorage.getItem('listComparatorHistory') || '[]');
    history     = history.filter(item => item.id !== id);
    localStorage.setItem('listComparatorHistory', JSON.stringify(history));
    loadHistory();
    showNotification('Item excluído do histórico!');
}

function clearHistory() {
    if (!confirm('Tem certeza que deseja limpar todo o histórico? Esta ação não pode ser desfeita.')) return;
    localStorage.removeItem('listComparatorHistory');
    loadHistory();
    showNotification('Histórico limpo com sucesso!');
}

// FIX: debounce na busca do histórico para evitar re-renderizações excessivas
function filterHistory() {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(loadHistory, 200);
}

function setHistoryFilter(filter) {
    historyFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.filter-btn[data-filter="${filter}"]`);
    if (activeBtn) activeBtn.classList.add('active');
    loadHistory();
}

// ─── Atalhos de teclado ───────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
    // Esc: fecha modal
    if (e.key === 'Escape') {
        const modal = document.getElementById('save-modal');
        if (modal.style.display === 'flex') closeSaveModal();
    }
    // Ctrl+Enter: executa comparação
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        compareLists();
    }
    // Enter no modal: salva
    if (e.key === 'Enter' && document.activeElement?.id === 'comparison-name') {
        saveComparisonWithName();
    }
});
