/* ========================================
   FlowSync — Application Logic
   ======================================== */

(function () {
  'use strict';

  // ============ Data Layer ============
  const STORAGE_KEY = 'flowsync_data';
  const THEME_KEY = 'flowsync_theme';

  const defaultCards = [
    {
      id: generateId(),
      title: '如何通过双向链接构建第二大脑？',
      content: '链接不仅仅是引用，更是思维的突触。当我们在卡片之间建立连接时，实际上是在模拟大脑神经网络的工作方式。每一个节点都可以成为新想法的起点，每一条链接都可能激发意想不到的灵感。',
      tags: ['AI', '产品设计', '知识管理'],
      links: ['Notion 原理', '网络科学'],
      source: 'sspai.com/post/12345',
      starred: false,
      status: 'inbox',
      createdAt: Date.now() - 120000,
    },
    {
      id: generateId(),
      title: '卢曼卡片盒笔记法的核心原则',
      content: '卢曼的卡片盒系统包含三种类型的笔记：文献笔记、闪念笔记和永久笔记。核心在于原子化——每张卡片只表达一个完整的想法，并通过编号系统与其他卡片建立联系。这种方法让知识像网络一样生长，而不是像树一样僵硬。',
      tags: ['笔记方法', '知识管理'],
      links: ['第二大脑', 'Zettelkasten'],
      source: 'notion.so/article/zettelkasten',
      starred: true,
      status: 'flow',
      createdAt: Date.now() - 86400000 * 180,
    },
    {
      id: generateId(),
      title: 'Obsidian 必装插件清单 2025',
      content: '1. Dataview — 将笔记变成数据库查询\n2. Templater — 自动化笔记模板\n3. Graph Analysis — 深度分析知识图谱\n4. Kanban — 可视化任务管理\n5. Excalidraw — 手绘思维导图',
      tags: ['工具', 'Obsidian'],
      links: ['个人知识管理', '效率工具'],
      source: 'pkmer.cn/obsidian-plugins',
      starred: true,
      status: 'inbox',
      createdAt: Date.now() - 86400000 * 7,
    },
    {
      id: generateId(),
      title: 'AI 时代的信息筛选策略',
      content: '面对信息过载，我们需要建立三层过滤系统：第一层是自动化筛选（RSS + AI 摘要），第二层是快速扫描（标题 + 关键词匹配），第三层是深度阅读（仅对通过前两层的内容投入时间）。关键是接受"错过"是正常的。',
      tags: ['AI', '信息管理', '效率'],
      links: ['信息过载', 'AI 助手'],
      source: 'mp.weixin.qq.com/s/abc123',
      starred: false,
      status: 'inbox',
      createdAt: Date.now() - 3600000,
    },
    {
      id: generateId(),
      title: '渐进式阅读：从碎片到体系',
      content: '渐进式阅读的核心步骤：1) 快速浏览，标记感兴趣的段落；2) 提取关键观点到卡片中；3) 与已有知识建立链接；4) 定期回顾和重组。每次阅读不需要完全理解，允许知识在多次接触中逐渐深化。',
      tags: ['阅读方法', '学习'],
      links: ['间隔重复', '知识管理'],
      source: 'anki-guide.com/incremental-reading',
      starred: false,
      status: 'flow',
      createdAt: Date.now() - 86400000 * 30,
    },
    {
      id: generateId(),
      title: 'PARA 方法论：用 4 个文件夹管理一切',
      content: 'Tiago Forte 提出的 PARA 系统将所有信息分为四类：Projects（项目）、Areas（领域）、Resources（资源）、Archives（归档）。核心思想是按"可操作性"而非"主题"来组织信息，让你的知识库服务于行动。',
      tags: ['方法论', '知识管理', '效率'],
      links: ['GTD', '第二大脑', 'Building a Second Brain'],
      source: 'fortelabs.com/para',
      starred: false,
      status: 'inbox',
      createdAt: Date.now() - 86400000 * 3,
    },
  ];

  let state = {
    cards: [],
    currentView: 'inbox',
    activeCardId: null,
    editingCardId: null,
    searchQuery: '',
  };

  // ============ Utilities ============
  function generateId() {
    return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state.cards = JSON.parse(raw);
      } else {
        state.cards = defaultCards;
        saveState();
      }
    } catch {
      state.cards = defaultCards;
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cards));
  }

  function timeAgo(ts) {
    const diff = Date.now() - ts;
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return '刚刚';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}分钟前`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}小时前`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}天前`;
    const month = Math.floor(day / 30);
    if (month < 12) return `${month}个月前`;
    return `${Math.floor(month / 12)}年前`;
  }

  function truncateUrl(url) {
    if (!url) return '';
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ============ DOM References ============
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const captureInput = $('#captureInput');
  const captureTextarea = $('#captureTextarea');
  const tagInput = $('#tagInput');
  const lightningExpand = $('#lightningExpand');
  const btnMarkdown = $('#btnMarkdown');
  const btnCapture = $('#btnCapture');
  const btnSaveNote = $('#btnSaveNote');
  const cardDeck = $('#cardDeck');
  const emptyState = $('#emptyState');
  const streamTitle = $('#streamTitle');
  const searchInput = $('#searchInput');
  const inboxBadge = $('#inboxBadge');
  const btnThemeToggle = $('#btnThemeToggle');
  const editModal = $('#editModal');
  const btnCloseModal = $('#btnCloseModal');
  const btnCancelEdit = $('#btnCancelEdit');
  const btnSaveEdit = $('#btnSaveEdit');
  const editTitle = $('#editTitle');
  const editContent = $('#editContent');
  const editTags = $('#editTags');
  const editSource = $('#editSource');
  const editLinks = $('#editLinks');
  const aiContext = $('#aiContext');
  const aiBody = $('#aiBody');
  const aiSuggestions = $('#aiSuggestions');
  const aiCards = $('#aiCards');
  const aiPlaceholder = $('.ai-placeholder');
  const btnCloseAI = $('#btnCloseAI');
  const similarityFill = $('#similarityFill');
  const similarityValue = $('#similarityValue');
  const graphCanvas = $('#graphCanvas');
  const toastContainer = $('#toastContainer');
  const focusLogo = $('#focusLogo');
  const userPopover = $('#userPopover');
  const popoverClose = $('#popoverClose');
  const dashTotalCards = $('#dashTotalCards');
  const dashTotalLinks = $('#dashTotalLinks');
  const dashDailyAvg = $('#dashDailyAvg');
  const syncDot = $('#syncDot');
  const syncText = $('#syncText');
  const btnForceSync = $('#btnForceSync');
  const btnExportData = $('#btnExportData');
  const btnLogout = $('#btnLogout');

  // ============ Theme ============
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    document.body.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const current = document.body.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    // Redraw graph if active card
    if (state.activeCardId) drawGraph(state.cards.find(c => c.id === state.activeCardId));
  }

  // ============ Toast ============
  function showToast(message, icon = '✅') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ============ Navigation ============
  function setView(view) {
    state.currentView = view;
    state.activeCardId = null;

    // Update nav
    $$('.focus-item[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Update title
    const titles = { inbox: 'Inbox', flow: 'Flow', starred: 'Starred', trash: 'Trash' };
    streamTitle.textContent = titles[view] || view;

    renderCards();
    renderAIPlaceholder();
  }

  // ============ Filtering ============
  function getFilteredCards() {
    let cards = state.cards;

    // View filter
    switch (state.currentView) {
      case 'inbox':
        cards = cards.filter(c => c.status === 'inbox');
        break;
      case 'flow':
        cards = cards.filter(c => c.status === 'flow');
        break;
      case 'starred':
        cards = cards.filter(c => c.starred && c.status !== 'trash');
        break;
      case 'trash':
        cards = cards.filter(c => c.status === 'trash');
        break;
    }

    // Search filter
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      cards = cards.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.content.toLowerCase().includes(q) ||
        c.tags.some(t => t.toLowerCase().includes(q)) ||
        c.links.some(l => l.toLowerCase().includes(q))
      );
    }

    // Sort by time desc
    return cards.sort((a, b) => b.createdAt - a.createdAt);
  }

  // ============ Render Cards ============
  function renderCards() {
    const cards = getFilteredCards();
    updateBadge();

    if (cards.length === 0) {
      cardDeck.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    cardDeck.innerHTML = cards.map((card, i) => `
      <div class="knowledge-card ${card.starred ? 'starred' : ''} ${card.id === state.activeCardId ? 'active' : ''}"
           data-id="${card.id}"
           style="animation-delay: ${i * 40}ms"
           draggable="true">
        <div class="card-top">
          <div class="card-tags">
            ${card.tags.map(t => `<span class="card-tag">${escapeHtml(t)}</span>`).join('')}
          </div>
          <span class="card-time">${timeAgo(card.createdAt)}</span>
        </div>
        <div class="card-title">${escapeHtml(card.title)}</div>
        <div class="card-body">${escapeHtml(card.content)}</div>
        ${card.links.length ? `
          <div class="card-links">
            ${card.links.map(l => `<span class="card-link">${escapeHtml(l)}</span>`).join('')}
          </div>
        ` : ''}
        <div class="card-footer">
          <a class="card-source" href="${card.source ? 'https://' + card.source : '#'}" target="_blank" rel="noopener" title="${escapeHtml(card.source || '')}">
            ${card.source ? escapeHtml(truncateUrl(card.source)) : '本地笔记'}
          </a>
          <div class="card-actions">
            <button class="card-action card-star ${card.starred ? 'active' : ''}" data-action="star" title="星标">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${card.starred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
            <button class="card-action" data-action="edit" title="编辑">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="card-action" data-action="share" title="分享">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            </button>
            ${state.currentView === 'trash' ? `
              <button class="card-action" data-action="restore" title="恢复">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
              </button>
            ` : `
              <button class="card-action card-delete" data-action="delete" title="删除">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            `}
          </div>
        </div>
      </div>
    `).join('');
  }

  function updateBadge() {
    const count = state.cards.filter(c => c.status === 'inbox').length;
    inboxBadge.textContent = count;
    inboxBadge.classList.toggle('visible', count > 0);
  }

  // ============ Card Actions ============
  function handleCardClick(e) {
    const card = e.target.closest('.knowledge-card');
    if (!card) return;

    const action = e.target.closest('[data-action]');
    const cardId = card.dataset.id;
    const cardData = state.cards.find(c => c.id === cardId);
    if (!cardData) return;

    if (action) {
      e.stopPropagation();
      const act = action.dataset.action;

      switch (act) {
        case 'star':
          cardData.starred = !cardData.starred;
          saveState();
          renderCards();
          showToast(cardData.starred ? '已添加星标' : '已取消星标', cardData.starred ? '⭐' : '☆');
          break;
        case 'edit':
          openEditModal(cardData);
          break;
        case 'share':
          shareCard(cardData);
          break;
        case 'delete':
          cardData.status = 'trash';
          saveState();
          renderCards();
          showToast('已移入回收站', '🗑️');
          break;
        case 'restore':
          cardData.status = 'inbox';
          saveState();
          renderCards();
          showToast('已恢复到收件箱', '📥');
          break;
      }
      return;
    }

    // Toggle body expand
    const body = card.querySelector('.card-body');
    body.classList.toggle('expanded');

    // Set active card
    state.activeCardId = cardId;
    $$('.knowledge-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');

    // Show AI suggestions
    showAISuggestions(cardData);
  }

  // ============ Share ============
  async function shareCard(card) {
    const text = `${card.title}\n\n${card.content}\n\n标签: ${card.tags.join(', ')}${card.source ? '\n来源: ' + card.source : ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: card.title, text });
      } catch {}
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      showToast('已复制到剪贴板', '📋');
    }
  }

  // ============ Edit Modal ============
  function openEditModal(card) {
    state.editingCardId = card.id;
    editTitle.value = card.title;
    editContent.value = card.content;
    editTags.value = card.tags.join(', ');
    editSource.value = card.source || '';
    editLinks.value = card.links.join(', ');
    editModal.classList.add('active');
  }

  function closeEditModal() {
    state.editingCardId = null;
    editModal.classList.remove('active');
  }

  function saveEdit() {
    const card = state.cards.find(c => c.id === state.editingCardId);
    if (!card) return;

    card.title = editTitle.value.trim();
    card.content = editContent.value.trim();
    card.tags = editTags.value.split(',').map(t => t.trim()).filter(Boolean);
    card.source = editSource.value.trim();
    card.links = editLinks.value.split(',').map(l => l.trim()).filter(Boolean);

    saveState();
    renderCards();
    closeEditModal();
    showToast('卡片已更新', '✏️');
  }

  // ============ Quick Capture ============
  function handleQuickCapture() {
    const text = captureInput.value.trim();
    if (!text) return;

    // Check if it's Markdown mode (expanded)
    if (lightningExpand.classList.contains('active')) {
      saveExpandedNote();
      return;
    }

    // Quick capture: treat as title, auto-detect links
    const newCard = {
      id: generateId(),
      title: text,
      content: '',
      tags: [],
      links: extractLinks(text),
      source: extractUrl(text),
      starred: false,
      status: 'inbox',
      createdAt: Date.now(),
    };

    state.cards.unshift(newCard);
    saveState();
    captureInput.value = '';
    renderCards();
    showToast('已保存到收件箱', '⚡');

    if (state.currentView !== 'inbox') setView('inbox');
  }

  function saveExpandedNote() {
    const title = captureInput.value.trim();
    const content = captureTextarea.value.trim();
    const tags = tagInput.value.split(',').map(t => t.trim()).filter(Boolean);

    if (!title && !content) return;

    const newCard = {
      id: generateId(),
      title: title || content.split('\n')[0].replace(/^#+\s*/, '').slice(0, 60),
      content: content,
      tags: tags,
      links: extractLinks(content),
      source: extractUrl(content),
      starred: false,
      status: 'inbox',
      createdAt: Date.now(),
    };

    state.cards.unshift(newCard);
    saveState();

    captureInput.value = '';
    captureTextarea.value = '';
    tagInput.value = '';
    lightningExpand.classList.remove('active');

    renderCards();
    showToast('已保存到收件箱', '⚡');

    if (state.currentView !== 'inbox') setView('inbox');
  }

  function extractLinks(text) {
    const matches = text.match(/\[\[(.*?)\]\]/g);
    if (!matches) return [];
    return matches.map(m => m.replace(/\[\[|\]\]/g, ''));
  }

  function extractUrl(text) {
    const match = text.match(/https?:\/\/[^\s\]]+/);
    return match ? match[0].replace(/^https?:\/\//, '') : '';
  }

  // ============ AI Suggestions ============
  function showAISuggestions(card) {
    if (!card) return;

    // Find related cards by tags, links, and content similarity
    const related = state.cards
      .filter(c => c.id !== card.id && c.status !== 'trash')
      .map(c => {
        let score = 0;
        // Tag overlap
        const tagOverlap = card.tags.filter(t => c.tags.includes(t)).length;
        score += tagOverlap * 20;
        // Link overlap
        const linkOverlap = card.links.filter(l => c.links.includes(l)).length;
        score += linkOverlap * 25;
        // Simple content similarity (shared words)
        const wordsA = new Set(card.content.toLowerCase().split(/\s+/));
        const wordsB = new Set(c.content.toLowerCase().split(/\s+/));
        let shared = 0;
        wordsA.forEach(w => { if (w.length > 2 && wordsB.has(w)) shared++; });
        score += Math.min(shared * 3, 30);
        // Title similarity
        if (c.title.toLowerCase().includes(card.title.toLowerCase().slice(0, 4))) score += 15;
        return { card: c, score: Math.min(score, 100) };
      })
      .filter(r => r.score > 10)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (related.length === 0) {
      renderAIPlaceholder();
      return;
    }

    aiPlaceholder.style.display = 'none';
    aiSuggestions.style.display = 'block';

    aiCards.innerHTML = related.map(r => `
      <div class="ai-card" data-id="${r.card.id}">
        <div class="ai-card-time">${timeAgo(r.card.createdAt)}</div>
        <div class="ai-card-title">${escapeHtml(r.card.title)}</div>
      </div>
    `).join('');

    // Similarity bar
    const avgScore = Math.round(related.reduce((s, r) => s + r.score, 0) / related.length);
    requestAnimationFrame(() => {
      similarityFill.style.width = avgScore + '%';
      similarityValue.textContent = avgScore + '%';
    });

    // Draw knowledge graph
    drawGraph(card, related.map(r => r.card));

    // Show AI panel on mobile
    if (window.innerWidth <= 1100) {
      aiContext.classList.add('visible');
    }
  }

  function renderAIPlaceholder() {
    aiPlaceholder.style.display = 'flex';
    aiSuggestions.style.display = 'none';
  }

  // ============ Knowledge Graph (Canvas) ============
  function drawGraph(centerCard, relatedCards) {
    if (!centerCard) return;
    relatedCards = relatedCards || [];

    const ctx = graphCanvas.getContext('2d');
    const W = graphCanvas.width;
    const H = graphCanvas.height;
    const isDark = document.body.getAttribute('data-theme') === 'dark';

    ctx.clearRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2;

    const nodes = [
      { x: cx, y: cy, label: centerCard.title.slice(0, 8) + '…', r: 22, main: true },
    ];

    const angleStep = (2 * Math.PI) / Math.max(relatedCards.length, 1);
    relatedCards.forEach((c, i) => {
      const angle = angleStep * i - Math.PI / 2;
      nodes.push({
        x: cx + Math.cos(angle) * 70,
        y: cy + Math.sin(angle) * 60,
        label: c.title.slice(0, 6) + '…',
        r: 16,
        main: false,
      });
    });

    // Draw edges
    ctx.strokeStyle = isDark ? 'rgba(59,130,246,0.3)' : 'rgba(37,99,235,0.15)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < nodes.length; i++) {
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      ctx.lineTo(nodes[i].x, nodes[i].y);
      ctx.stroke();
    }

    // Draw nodes
    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      if (n.main) {
        ctx.fillStyle = isDark ? '#3B82F6' : '#2563EB';
      } else {
        ctx.fillStyle = isDark ? '#2A2A2A' : '#F0EFED';
      }
      ctx.fill();
      ctx.strokeStyle = isDark ? '#3B82F6' : '#2563EB';
      ctx.lineWidth = n.main ? 2 : 1;
      ctx.stroke();

      // Label
      ctx.fillStyle = n.main ? '#FFFFFF' : (isDark ? '#E8E8E7' : '#1A1A19');
      ctx.font = `${n.main ? '500' : '400'} ${n.main ? 10 : 9}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.label, n.x, n.y);
    });
  }

  // ============ User Popover ============
  function togglePopover() {
    const isActive = userPopover.classList.contains('active');
    if (isActive) {
      closePopover();
    } else {
      openPopover();
    }
  }

  function openPopover() {
    updateDashboard();
    userPopover.classList.add('active');
  }

  function closePopover() {
    userPopover.classList.remove('active');
  }

  function updateDashboard() {
    const activeCards = state.cards.filter(c => c.status !== 'trash');
    const totalCards = activeCards.length;
    const totalLinks = activeCards.reduce((sum, c) => sum + (c.links ? c.links.length : 0), 0);

    // Calculate daily average
    let dailyAvg = 0;
    if (activeCards.length > 0) {
      const oldest = Math.min(...activeCards.map(c => c.createdAt));
      const daysSinceFirst = Math.max(1, Math.ceil((Date.now() - oldest) / 86400000));
      dailyAvg = (totalCards / daysSinceFirst).toFixed(1);
    }

    dashTotalCards.textContent = totalCards;
    dashTotalLinks.textContent = totalLinks;
    dashDailyAvg.textContent = dailyAvg;
  }

  function simulateSync() {
    syncDot.classList.add('syncing');
    syncText.textContent = '同步中...';
    btnForceSync.classList.add('syncing');

    setTimeout(() => {
      syncDot.classList.remove('syncing');
      syncText.textContent = '云同步：在线';
      btnForceSync.classList.remove('syncing');
      showToast('数据已同步至云端', '☁️');
    }, 1500);
  }

  function exportMarkdown() {
    const activeCards = state.cards.filter(c => c.status !== 'trash');
    let md = '# FlowSync 知识库导出\n\n';
    md += `> 导出时间：${new Date().toLocaleString('zh-CN')}\n`;
    md += `> 共 ${activeCards.length} 条知识碎片\n\n---\n\n`;

    activeCards.forEach((card, i) => {
      md += `## ${i + 1}. ${card.title}\n\n`;
      if (card.tags.length) md += `**标签：** ${card.tags.map(t => '`' + t + '`').join(' ')}\n\n`;
      md += `${card.content}\n\n`;
      if (card.links.length) md += `**链接：** ${card.links.map(l => '[[' + l + ']]').join(' ')}\n\n`;
      if (card.source) md += `**来源：** ${card.source}\n\n`;
      md += `*创建于 ${new Date(card.createdAt).toLocaleString('zh-CN')}*\n\n---\n\n`;
    });

    downloadFile('FlowSync_知识库.md', md, 'text/markdown');
    showToast('Markdown 导出成功', '📄');
    closePopover();
  }

  function exportJSON() {
    const activeCards = state.cards.filter(c => c.status !== 'trash');
    const data = {
      exportTime: new Date().toISOString(),
      totalCards: activeCards.length,
      cards: activeCards,
    };
    const json = JSON.stringify(data, null, 2);
    downloadFile('FlowSync_知识库.json', json, 'application/json');
    showToast('JSON 导出成功', '📦');
    closePopover();
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ============ Search ============
  function handleSearch() {
    state.searchQuery = searchInput.value.trim();
    renderCards();
  }

  // ============ Drag & Drop (Move to Flow) ============
  function handleDragStart(e) {
    const card = e.target.closest('.knowledge-card');
    if (!card) return;
    card.classList.add('dragging');
    e.dataTransfer.setData('text/plain', card.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd(e) {
    const card = e.target.closest('.knowledge-card');
    if (card) card.classList.remove('dragging');
  }

  function setupDropOnNav() {
    $$('.focus-item[data-view]').forEach(btn => {
      btn.addEventListener('dragover', e => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        btn.classList.add('active');
      });

      btn.addEventListener('dragleave', () => {
        if (btn.dataset.view !== state.currentView) {
          btn.classList.remove('active');
        }
      });

      btn.addEventListener('drop', e => {
        e.preventDefault();
        const cardId = e.dataTransfer.getData('text/plain');
        const card = state.cards.find(c => c.id === cardId);
        if (!card) return;

        const targetView = btn.dataset.view;
        if (targetView === 'starred') {
          card.starred = true;
          showToast('已添加星标', '⭐');
        } else if (targetView === 'trash') {
          card.status = 'trash';
          showToast('已移入回收站', '🗑️');
        } else if (targetView === 'flow') {
          card.status = 'flow';
          showToast('已移入 Flow', '🌐');
        } else if (targetView === 'inbox') {
          card.status = 'inbox';
          showToast('已移入 Inbox', '📥');
        }

        saveState();
        setView(state.currentView);

        // Reset nav active
        $$('.focus-item[data-view]').forEach(b => {
          b.classList.toggle('active', b.dataset.view === state.currentView);
        });
      });
    });
  }

  // ============ Event Bindings ============
  function bindEvents() {
    // User Popover
    focusLogo.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePopover();
    });

    popoverClose.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopover();
    });

    userPopover.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    document.addEventListener('click', (e) => {
      if (userPopover.classList.contains('active') && !userPopover.contains(e.target) && !focusLogo.contains(e.target)) {
        closePopover();
      }
    });

    btnForceSync.addEventListener('click', (e) => {
      e.stopPropagation();
      simulateSync();
    });

    btnExportData.addEventListener('click', (e) => {
      e.stopPropagation();
      exportMarkdown();
      exportJSON();
    });

    btnLogout.addEventListener('click', (e) => {
      e.stopPropagation();
      showToast('已退出登录', '👋');
      closePopover();
    });

    // Navigation
    $$('.focus-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    // Theme
    btnThemeToggle.addEventListener('click', toggleTheme);

    // Lightning Bar
    captureInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleQuickCapture();
      }
    });

    btnCapture.addEventListener('click', handleQuickCapture);

    // Markdown expand
    btnMarkdown.addEventListener('click', () => {
      lightningExpand.classList.toggle('active');
      if (lightningExpand.classList.contains('active')) {
        setTimeout(() => captureTextarea.focus(), 100);
      }
    });

    btnSaveNote.addEventListener('click', saveExpandedNote);

    captureTextarea.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        saveExpandedNote();
      }
    });

    // Card clicks
    cardDeck.addEventListener('click', handleCardClick);

    // Card drag
    cardDeck.addEventListener('dragstart', handleDragStart);
    cardDeck.addEventListener('dragend', handleDragEnd);
    setupDropOnNav();

    // Search
    searchInput.addEventListener('input', debounce(handleSearch, 200));

    // Edit Modal
    btnCloseModal.addEventListener('click', closeEditModal);
    btnCancelEdit.addEventListener('click', closeEditModal);
    btnSaveEdit.addEventListener('click', saveEdit);

    editModal.addEventListener('click', e => {
      if (e.target === editModal) closeEditModal();
    });

    // AI card click => navigate
    aiCards && document.addEventListener('click', e => {
      const aiCard = e.target.closest('.ai-card');
      if (!aiCard) return;
      const cardId = aiCard.dataset.id;
      const cardData = state.cards.find(c => c.id === cardId);
      if (!cardData) return;
      // Switch to the correct view
      if (cardData.status === 'trash') setView('trash');
      else if (cardData.starred && state.currentView === 'starred') { /* stay */ }
      else setView(cardData.status);

      // Scroll to and highlight
      setTimeout(() => {
        const el = document.querySelector(`.knowledge-card[data-id="${cardId}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          state.activeCardId = cardId;
          $$('.knowledge-card').forEach(c => c.classList.remove('active'));
          el.classList.add('active');
          showAISuggestions(cardData);
        }
      }, 100);
    });

    // Close AI on mobile
    btnCloseAI.addEventListener('click', () => {
      aiContext.classList.remove('visible');
      aiContext.classList.add('hidden');
      setTimeout(() => aiContext.classList.remove('hidden'), 300);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      // Cmd/Ctrl + K => focus search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
      }
      // Escape => close modal / AI
      if (e.key === 'Escape') {
        if (editModal.classList.contains('active')) closeEditModal();
        if (lightningExpand.classList.contains('active')) lightningExpand.classList.remove('active');
        if (userPopover.classList.contains('active')) closePopover();
      }
    });
  }

  // Debounce utility
  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  // ============ Init ============
  function init() {
    initTheme();
    loadState();
    bindEvents();
    setView('inbox');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
