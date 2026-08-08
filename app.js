document.addEventListener('DOMContentLoaded', () => {
    // ============================================================
    // 1. WORKSPACE SYSTEM (Multi-Niche Data Layer)
    // ============================================================
    const DEFAULT_WORKSPACES = [
        {
            id: 'monkey-ai',
            name: 'Monkey AI',
            icon: '🐵',
            pillars: ['AI Tools', 'Tutorials', 'News', 'Comparison'],
            checklistShort: ['Scripting', 'Gather B-roll', 'Record VO', 'Edit & Grade', 'Caption + Thumb'],
            checklistLong: ['Research & Outline', 'Script Draft', 'Record A-roll', 'Record B-roll', 'Voiceover', 'Edit & Grade', 'Thumbnail Design', 'SEO Tags', 'Caption + Schedule'],
            brand: {
                tone: 'Fun, accessible, slightly nerdy',
                defaultHashtags: '#AI #MonkeyAI #AITools #TechTips',
                platformPriority: ['youtube', 'tiktok', 'facebook']
            }
        },
        {
            id: 'beauty',
            name: 'Beauty/Makeup',
            icon: '💄',
            pillars: ['GRWM', 'Tutorial', 'Review', 'Haul', 'Trend'],
            checklistShort: ['Scripting', 'Prep Makeup Look', 'Film', 'Edit & Grade', 'Caption + Thumb'],
            checklistLong: ['Research & Outline', 'Script Draft', 'Prep Products', 'Film A-roll', 'Film B-roll', 'Voiceover', 'Edit & Grade', 'Thumbnail', 'SEO', 'Caption + Schedule'],
            brand: {
                tone: 'Warm, personal, relatable',
                defaultHashtags: '#Makeup #Beauty #GRWM #MakeupTutorial',
                platformPriority: ['tiktok', 'instagram', 'youtube']
            }
        },
        {
            id: 'ai-content',
            name: 'AI Content',
            icon: '🤖',
            pillars: ['Workflow', 'Prompt Engineering', 'Case Study', 'AI News', 'Tool Review'],
            checklistShort: ['Scripting', 'Screen Record', 'Record VO', 'Edit', 'Caption + Thumb'],
            checklistLong: ['Research & Outline', 'Script Draft', 'Screen Record Demo', 'Record Talking Head', 'Voiceover', 'Edit & Grade', 'Thumbnail', 'SEO', 'Caption + Schedule'],
            brand: {
                tone: 'Professional, insightful, practical',
                defaultHashtags: '#AIContent #Automation #AIWorkflow #Productivity',
                platformPriority: ['youtube', 'tiktok', 'facebook']
            }
        }
    ];

    // Load or init workspaces
    let workspaces = JSON.parse(localStorage.getItem('ch_workspaces'));
    if (!workspaces || workspaces.length === 0) {
        workspaces = DEFAULT_WORKSPACES;
        localStorage.setItem('ch_workspaces', JSON.stringify(workspaces));
    }

    let activeWsId = localStorage.getItem('ch_active') || workspaces[0].id;
    // Validate activeWsId exists
    if (!workspaces.find(w => w.id === activeWsId)) activeWsId = workspaces[0].id;

    function getWs() {
        return workspaces.find(w => w.id === activeWsId) || workspaces[0];
    }

    function wsKey(prefix) {
        return `${prefix}_${activeWsId}`;
    }

    // --- Workspace-aware data access ---
    function loadCards() {
        // Migrate old data if exists
        const oldCards = JSON.parse(localStorage.getItem('creatorHubCards'));
        if (oldCards && oldCards.length > 0 && !localStorage.getItem(wsKey('ch_cards'))) {
            // Migrate to first workspace
            localStorage.setItem(`ch_cards_${workspaces[0].id}`, JSON.stringify(oldCards));
            localStorage.removeItem('creatorHubCards');
        }
        let cards = JSON.parse(localStorage.getItem(wsKey('ch_cards'))) || [];
        // Migration: add default fields
        cards.forEach(c => {
            if (!c.priority) c.priority = 'medium';
            if (!c.pillar) c.pillar = '';
            if (!c.parentId) c.parentId = null;
            // Migrate old checklist format (boolean object) to dynamic
            if (c.checklist && typeof c.checklist === 'object' && ('scripting' in c.checklist || 'broll' in c.checklist)) {
                // Old format detected, convert
                const ws = getWs();
                const template = c.format === 'long' ? ws.checklistLong : ws.checklistShort;
                const oldChecks = Object.values(c.checklist);
                const newChecklist = {};
                template.forEach((step, i) => {
                    newChecklist[step] = oldChecks[i] || false;
                });
                c.checklist = newChecklist;
            }
        });
        return cards;
    }

    function saveCards(cards) {
        localStorage.setItem(wsKey('ch_cards'), JSON.stringify(cards));
    }

    function loadCompetitors() {
        const old = JSON.parse(localStorage.getItem('competitorsData'));
        if (old && old.length > 0 && !localStorage.getItem(wsKey('ch_comp'))) {
            localStorage.setItem(`ch_comp_${workspaces[0].id}`, JSON.stringify(old));
            localStorage.removeItem('competitorsData');
        }
        return JSON.parse(localStorage.getItem(wsKey('ch_comp'))) || [];
    }

    function saveCompetitors(data) {
        localStorage.setItem(wsKey('ch_comp'), JSON.stringify(data));
    }

    function loadDream100() {
        const old = JSON.parse(localStorage.getItem('dream100Data'));
        if (old && old.length > 0 && !localStorage.getItem(wsKey('ch_dream'))) {
            localStorage.setItem(`ch_dream_${workspaces[0].id}`, JSON.stringify(old));
            localStorage.removeItem('dream100Data');
        }
        return JSON.parse(localStorage.getItem(wsKey('ch_dream'))) || [];
    }

    function saveDream100(data) {
        localStorage.setItem(wsKey('ch_dream'), JSON.stringify(data));
    }

    function loadContentBank() {
        return JSON.parse(localStorage.getItem(wsKey('ch_bank'))) || { swipeFile: [], published: [] };
    }

    function saveContentBank(data) {
        localStorage.setItem(wsKey('ch_bank'), JSON.stringify(data));
    }

    function saveWorkspaces() {
        localStorage.setItem('ch_workspaces', JSON.stringify(workspaces));
    }

    // Current workspace data
    let cardsData = loadCards();
    let competitorsData = loadCompetitors();
    let dream100Data = loadDream100();
    let contentBankData = loadContentBank();

    function reloadWorkspaceData() {
        cardsData = loadCards();
        competitorsData = loadCompetitors();
        dream100Data = loadDream100();
        contentBankData = loadContentBank();
    }

    function saveData() {
        saveCards(cardsData);
        updateDashboardStats();
        if (typeof renderCalendar === 'function') renderCalendar();
    }

    // ============================================================
    // 2. WORKSPACE SWITCHER UI
    // ============================================================
    const wsSwitcher = document.getElementById('workspace-switcher');
    const wsCurrent = document.getElementById('workspace-current');
    const wsDropdown = document.getElementById('workspace-dropdown');
    const wsIconEl = document.getElementById('ws-icon');
    const wsNameEl = document.getElementById('ws-name');
    const headerBadge = document.getElementById('header-niche-badge');

    function renderWorkspaceSwitcher() {
        const ws = getWs();
        wsIconEl.textContent = ws.icon;
        wsNameEl.textContent = ws.name;
        headerBadge.textContent = `${ws.icon} ${ws.name}`;

        wsDropdown.innerHTML = '';
        workspaces.forEach(w => {
            const btn = document.createElement('button');
            btn.className = 'workspace-option' + (w.id === activeWsId ? ' active' : '');
            btn.innerHTML = `<span>${w.icon}</span> <span>${w.name}</span>${w.id === activeWsId ? '<i class="fa-solid fa-check ws-check"></i>' : ''}`;
            btn.addEventListener('click', () => {
                switchWorkspace(w.id);
            });
            wsDropdown.appendChild(btn);
        });

        // Add "+ Thêm Dự án" button at the bottom of dropdown
        const addBtn = document.createElement('button');
        addBtn.className = 'workspace-add-btn';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> <span>Thêm Dự án</span>';
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            wsSwitcher.classList.remove('open');
            openAddWorkspaceModal();
        });
        wsDropdown.appendChild(addBtn);
    }

    wsCurrent.addEventListener('click', (e) => {
        e.stopPropagation();
        wsSwitcher.classList.toggle('open');
    });

    document.addEventListener('click', () => {
        wsSwitcher.classList.remove('open');
    });

    function switchWorkspace(newId) {
        activeWsId = newId;
        localStorage.setItem('ch_active', newId);
        wsSwitcher.classList.remove('open');
        reloadWorkspaceData();
        renderWorkspaceSwitcher();
        renderAll();
    }

    function renderAll() {
        renderBoard();
        renderCompetitors();
        renderDream100();
        updateDashboardStats();
        renderDashFolders();
        renderSchedule();
        renderCalendar();
        renderContentBank();
        renderNicheSettings();
        updatePillarFilterOptions();
    }

    // ============================================================
    // 3. NAVIGATION LOGIC
    // ============================================================
    const navItems = document.querySelectorAll('.nav-item');
    const viewContainers = document.querySelectorAll('.view-container');
    const pageTitle = document.getElementById('page-title');

    const titleMap = {
        'dashboard': 'Dashboard Overview',
        'workflow': 'Workflow Management',
        'calendar': 'Social Calendar',
        'ideas': 'Inspiration Hub',
        'content-bank': 'Content Bank',
        'niche-settings': 'Niche Settings'
    };

    function switchView(targetId) {
        navItems.forEach(nav => {
            nav.classList.toggle('active', nav.getAttribute('data-target') === targetId);
        });
        viewContainers.forEach(view => view.classList.remove('active'));
        const targetView = document.getElementById(`view-${targetId}`);
        if (targetView) targetView.classList.add('active');
        if (titleMap[targetId]) pageTitle.textContent = titleMap[targetId];
    }

    navItems.forEach(item => {
        item.addEventListener('click', () => switchView(item.getAttribute('data-target')));
    });

    // ============================================================
    // 4. DATE DISPLAY
    // ============================================================
    const dateDisplay = document.getElementById('current-date');
    dateDisplay.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const todayISO = new Date().toISOString().split('T')[0];

    // ============================================================
    // 5. KANBAN BOARD
    // ============================================================
    const kanbanColumns = document.querySelectorAll('.kanban-column');

    let wfFilterPlatform = 'all';
    let wfFilterDeadline = 'all';
    let wfFilterPillar = 'all';
    let wfFilterFormat = 'all';
    let wfSortBy = 'priority';
    let wfSearchQuery = '';
    let selectedCardIds = new Set();

    function getDeadlineStatus(card) {
        if (!card.date || card.status === 'col-ready' || card.status === 'col-published') return 'none';
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const cardDate = new Date(card.date + 'T00:00:00');
        const diffDays = Math.ceil((cardDate - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return 'overdue';
        if (diffDays <= 2) return 'soon';
        return 'safe';
    }

    function getChecklistProgress(card) {
        if (!card.checklist || typeof card.checklist !== 'object') return { done: 0, total: 0 };
        const vals = Object.values(card.checklist);
        return { done: vals.filter(Boolean).length, total: vals.length };
    }

    function sortCards(cards) {
        const po = { high: 0, medium: 1, low: 2 };
        return [...cards].sort((a, b) => {
            if (wfSortBy === 'priority') return (po[a.priority] || 1) - (po[b.priority] || 1);
            if (wfSortBy === 'deadline') return (a.date || '9999') < (b.date || '9999') ? -1 : 1;
            if (wfSortBy === 'name') return (a.title || '').localeCompare(b.title || '');
            if (wfSortBy === 'created') return (b.id || '').localeCompare(a.id || '');
            return 0;
        });
    }

    function filterCard(card) {
        if (wfFilterPlatform !== 'all') {
            const plats = card.platforms || ['tiktok'];
            if (!plats.includes(wfFilterPlatform)) return false;
        }
        if (wfFilterPillar !== 'all' && card.pillar !== wfFilterPillar) return false;
        if (wfFilterFormat !== 'all' && card.format !== wfFilterFormat) return false;
        if (wfFilterDeadline !== 'all') {
            const s = getDeadlineStatus(card);
            if (wfFilterDeadline === 'overdue' && s !== 'overdue') return false;
            if (wfFilterDeadline === 'today' && card.date !== todayISO) return false;
            if (wfFilterDeadline === 'week') {
                if (!card.date) return false;
                const t = new Date(); t.setHours(0, 0, 0, 0);
                const end = new Date(t); end.setDate(end.getDate() + (7 - end.getDay()));
                const cd = new Date(card.date + 'T00:00:00');
                if (cd < t || cd > end) return false;
            }
        }
        if (wfSearchQuery && !(card.title || '').toLowerCase().includes(wfSearchQuery.toLowerCase())) return false;
        return true;
    }

    const platformNames = { tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram' };
    const priorityIcons = { high: '🔥', medium: '⚡', low: '💧' };
    const priorityLabels = { high: 'High', medium: 'Med', low: 'Low' };

    function renderBoard() {
        kanbanColumns.forEach(col => col.querySelector('.kanban-cards').innerHTML = '');
        const sorted = sortCards(cardsData);

        sorted.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'kanban-card';
            cardEl.setAttribute('draggable', 'true');
            cardEl.setAttribute('data-id', card.id);

            if (!filterCard(card)) cardEl.classList.add('hidden-card');

            const dlStatus = getDeadlineStatus(card);
            if (dlStatus === 'overdue') cardEl.classList.add('deadline-overdue');
            else if (dlStatus === 'soon') cardEl.classList.add('deadline-soon');
            else if (dlStatus === 'safe') cardEl.classList.add('deadline-safe');
            if (selectedCardIds.has(card.id)) cardEl.classList.add('selected');

            const shortDate = card.date ? new Date(card.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
            const plats = card.platforms || ['tiktok'];
            const tagsHtml = plats.map(p => `<span class="tag ${p}">${platformNames[p] || p}</span>`).join(' ');

            const priority = card.priority || 'medium';
            const priorityHtml = `<span class="priority-indicator ${priority}">${priorityIcons[priority]} ${priorityLabels[priority]}</span>`;

            let deadlineBadgeHtml = '';
            if (dlStatus === 'overdue') deadlineBadgeHtml = `<span class="deadline-badge overdue"><i class="fa-solid fa-triangle-exclamation"></i> Quá hạn</span>`;
            else if (dlStatus === 'soon') deadlineBadgeHtml = `<span class="deadline-badge soon"><i class="fa-solid fa-clock"></i> Sắp đến hạn</span>`;

            const progress = getChecklistProgress(card);
            const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
            const progressHtml = progress.total > 0 ? `
                <div class="card-progress">
                    <div class="card-progress-bar"><div class="card-progress-fill ${pct === 100 ? 'complete' : ''}" style="width: ${pct}%"></div></div>
                    <div class="card-progress-text"><span>${progress.done}/${progress.total} tasks</span><span>${pct}%</span></div>
                </div>` : '';

            const formatHtml = `<span class="format-badge ${card.format || 'short'}">${card.format === 'long' ? '🎬 Long' : '⚡ Short'}</span>`;
            const pillarHtml = card.pillar ? `<span class="pillar-tag">${card.pillar}</span>` : '';
            const clipHtml = card.parentId ? `<span class="clip-badge"><i class="fa-solid fa-link"></i> Clip</span>` : '';

            cardEl.innerHTML = `
                <input type="checkbox" class="card-select" data-id="${card.id}" ${selectedCardIds.has(card.id) ? 'checked' : ''}>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; padding-right: 20px;">
                    <h4 style="margin-bottom: 0;">${card.title}</h4>
                </div>
                <div style="display: flex; gap: 4px; align-items: center; margin-top: 6px; flex-wrap: wrap;">
                    ${priorityHtml} ${formatHtml} ${clipHtml} ${deadlineBadgeHtml}
                </div>
                <div style="display: flex; gap: 4px; align-items: center; margin-top: 6px; flex-wrap: wrap;">
                    ${pillarHtml}
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; flex-wrap: wrap; gap: 4px;">
                    <div>${tagsHtml}</div>
                    <span style="font-size: 0.75rem; color: #8C7A78;"><i class="fa-regular fa-clock"></i> ${shortDate}</span>
                </div>
                ${progressHtml}
            `;

            attachDragEvents(cardEl);
            attachClickEvent(cardEl, card);

            const selectCb = cardEl.querySelector('.card-select');
            selectCb.addEventListener('click', (e) => {
                e.stopPropagation();
                if (selectCb.checked) { selectedCardIds.add(card.id); cardEl.classList.add('selected'); }
                else { selectedCardIds.delete(card.id); cardEl.classList.remove('selected'); }
                updateBatchBar();
            });

            let column = document.getElementById(card.status);
            if (!column) { card.status = 'col-idea'; column = document.getElementById('col-idea'); saveData(); }
            if (column) column.querySelector('.kanban-cards').appendChild(cardEl);
        });

        updateColumnCounts();
        updatePipeline();
        updateWorkflowStats();
    }

    function updateColumnCounts() {
        kanbanColumns.forEach(col => {
            col.querySelector('.count').textContent = col.querySelectorAll('.kanban-card:not(.hidden-card)').length;
        });
    }

    // ============================================================
    // 6. DRAG AND DROP
    // ============================================================
    let draggedCard = null;

    function attachDragEvents(card) {
        card.addEventListener('dragstart', () => { draggedCard = card; setTimeout(() => card.style.opacity = '0.5', 0); });
        card.addEventListener('dragend', () => { draggedCard = null; setTimeout(() => card.style.opacity = '1', 0); });
    }

    kanbanColumns.forEach(column => {
        column.addEventListener('dragover', e => e.preventDefault());
        column.addEventListener('dragenter', e => { e.preventDefault(); column.style.background = 'rgba(255, 255, 255, 0.8)'; });
        column.addEventListener('dragleave', () => { column.style.background = 'rgba(255, 255, 255, 0.5)'; });
        column.addEventListener('drop', e => {
            e.preventDefault();
            column.style.background = 'rgba(255, 255, 255, 0.5)';
            if (draggedCard) {
                column.querySelector('.kanban-cards').appendChild(draggedCard);
                const cardId = draggedCard.getAttribute('data-id');
                const newStatus = column.id;
                const ci = cardsData.findIndex(c => c.id === cardId);
                if (ci > -1) {
                    const oldStatus = cardsData[ci].status;
                    cardsData[ci].status = newStatus;
                    if (document.getElementById('card-id').value === cardId) document.getElementById('f-status').value = newStatus;
                    saveData();
                    updateColumnCounts();
                    updatePipeline();
                    updateWorkflowStats();
                    if (newStatus === 'col-ready' && oldStatus !== 'col-ready') {
                        launchConfetti();
                        column.classList.add('celebrating');
                        setTimeout(() => column.classList.remove('celebrating'), 3000);
                    }
                    // Auto-add to Content Bank when moved to Published
                    if (newStatus === 'col-published' && oldStatus !== 'col-published') {
                        autoAddToPublished(cardsData[ci]);
                    }
                }
            }
        });
    });

    // ============================================================
    // 7. FULLSCREEN EDITOR
    // ============================================================
    const fullscreenEditor = document.getElementById('fullscreen-editor');
    const fId = document.getElementById('card-id');
    const fParentId = document.getElementById('card-parent-id');
    const fTitle = document.getElementById('f-title');
    const fDate = document.getElementById('f-date');
    const fFormat = document.getElementById('f-format');
    const fPillar = document.getElementById('f-pillar');
    const fPriority = document.getElementById('f-priority');
    const pChecks = document.querySelectorAll('.p-check');
    const fStatus = document.getElementById('f-status');
    const fRefScript = document.getElementById('f-ref-script');
    const fScript = document.getElementById('f-script');
    const storyboardRows = document.getElementById('storyboard-rows');
    const productionChecklist = document.getElementById('production-checklist');
    const vpCaption = document.getElementById('f-vp-caption');
    const vpHashtags = document.getElementById('f-vp-hashtags');
    const vpThumbnail = document.getElementById('f-vp-thumbnail');
    const seoFields = document.getElementById('seo-fields');
    const vpSeoTitle = document.getElementById('f-vp-seo-title');
    const vpSeoDesc = document.getElementById('f-vp-seo-desc');
    const vpSeoTags = document.getElementById('f-vp-seo-tags');
    const formTitle = document.getElementById('form-title');
    const editorFormatBadge = document.getElementById('editor-format-badge');
    const editorParentLink = document.getElementById('editor-parent-link');
    const btnDeleteScript = document.getElementById('btn-delete-script');
    const btnCreateClips = document.getElementById('btn-create-clips');
    const btnMarkPublished = document.getElementById('btn-mark-published');

    // Populate pillar dropdown from current workspace
    function updatePillarDropdowns() {
        const ws = getWs();
        [fPillar, document.getElementById('swipe-pillar')].forEach(sel => {
            if (!sel) return;
            const currentVal = sel.value;
            sel.innerHTML = '<option value="">-- Chọn --</option>';
            ws.pillars.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p; opt.textContent = p;
                sel.appendChild(opt);
            });
            sel.value = currentVal;
        });
    }

    function updatePillarFilterOptions() {
        const ws = getWs();
        const sel = document.getElementById('wf-filter-pillar');
        if (!sel) return;
        sel.innerHTML = '<option value="all">Tất cả</option>';
        ws.pillars.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p; opt.textContent = p;
            sel.appendChild(opt);
        });
    }

    // Dynamic checklist render
    function renderDynamicChecklist(format, checklistData) {
        const ws = getWs();
        const template = format === 'long' ? ws.checklistLong : ws.checklistShort;
        productionChecklist.innerHTML = '';
        template.forEach(step => {
            const li = document.createElement('li');
            const checked = checklistData && checklistData[step] ? 'checked' : '';
            li.innerHTML = `<label><input type="checkbox" class="chk-dynamic" data-step="${step}" ${checked}> ${step}</label>`;
            productionChecklist.appendChild(li);
        });
    }

    // Format change logic
    fFormat.addEventListener('change', (e) => {
        const isLong = e.target.value === 'long';
        seoFields.style.display = isLong ? 'block' : 'none';
        editorFormatBadge.textContent = isLong ? '🎬 Long Video' : '⚡ Short Video';
        editorFormatBadge.style.background = isLong ? 'rgba(211,130,111,0.15)' : 'rgba(249,168,37,0.15)';
        editorFormatBadge.style.color = isLong ? '#BF6A57' : '#F57F17';

        // Show/hide Create Clips button
        if (fId.value) {
            btnCreateClips.style.display = isLong ? 'inline-flex' : 'none';
        }

        // Update platform defaults
        if (isLong) {
            pChecks.forEach(chk => {
                chk.disabled = false;
                chk.checked = (chk.value === 'youtube' || chk.value === 'facebook');
            });
        } else {
            pChecks.forEach(chk => { chk.disabled = false; });
        }

        // Re-render checklist
        const currentChecklist = {};
        document.querySelectorAll('.chk-dynamic').forEach(chk => {
            currentChecklist[chk.dataset.step] = chk.checked;
        });
        renderDynamicChecklist(e.target.value, currentChecklist);
    });

    // Storyboard
    function renderStoryboard(scenes) {
        storyboardRows.innerHTML = '';
        if (!scenes || scenes.length === 0) { addStoryboardRow('', ''); return; }
        scenes.forEach(s => addStoryboardRow(s.visual, s.audio));
    }

    function addStoryboardRow(visual = '', audio = '') {
        const row = document.createElement('div');
        row.className = 'storyboard-row';
        const index = storyboardRows.children.length + 1;
        row.innerHTML = `
            <div class="storyboard-cell">${index}</div>
            <div class="storyboard-cell"><textarea class="s-visual" placeholder="Góc máy, cảnh quay...">${visual}</textarea></div>
            <div class="storyboard-cell"><textarea class="s-audio" placeholder="Lời đọc...">${audio}</textarea></div>
            <div class="storyboard-cell"><button type="button" class="btn-remove-scene" style="background:none; border:none; color: #D3826F; cursor:pointer;"><i class="fa-solid fa-trash"></i></button></div>
        `;
        row.querySelector('.btn-remove-scene').addEventListener('click', () => {
            row.remove();
            Array.from(storyboardRows.children).forEach((r, i) => { r.firstElementChild.textContent = i + 1; });
        });
        storyboardRows.appendChild(row);
    }

    document.getElementById('btn-add-scene').addEventListener('click', () => addStoryboardRow());

    // Open Editor
    function openEditor(cardData = null) {
        fullscreenEditor.classList.add('active');
        updatePillarDropdowns();

        if (cardData) {
            fId.value = cardData.id;
            fParentId.value = cardData.parentId || '';
            fTitle.value = cardData.title || '';
            fDate.value = cardData.date || todayISO;
            fFormat.value = cardData.format || 'short';
            fPillar.value = cardData.pillar || '';
            fPriority.value = cardData.priority || 'medium';
            fStatus.value = cardData.status || 'col-idea';

            const plats = cardData.platforms || ['tiktok'];
            pChecks.forEach(chk => { chk.disabled = false; chk.checked = plats.includes(chk.value); });

            fRefScript.value = cardData.refScript || '';
            fScript.value = cardData.scriptText || '';
            renderStoryboard(cardData.storyboard || []);
            renderDynamicChecklist(cardData.format || 'short', cardData.checklist || {});

            // Viral Package
            const vp = cardData.viralPackage || {};
            vpCaption.value = vp.caption || '';
            vpHashtags.value = vp.hashtags || getWs().brand.defaultHashtags || '';
            vpThumbnail.value = vp.thumbnail || '';
            vpSeoTitle.value = vp.seoTitle || '';
            vpSeoDesc.value = vp.seoDesc || '';
            vpSeoTags.value = vp.seoTags || '';

            // Format badge
            const isLong = cardData.format === 'long';
            seoFields.style.display = isLong ? 'block' : 'none';
            editorFormatBadge.textContent = isLong ? '🎬 Long Video' : '⚡ Short Video';
            editorFormatBadge.style.background = isLong ? 'rgba(211,130,111,0.15)' : 'rgba(249,168,37,0.15)';
            editorFormatBadge.style.color = isLong ? '#BF6A57' : '#F57F17';

            // Parent link for clips
            if (cardData.parentId) {
                const parent = cardsData.find(c => c.id === cardData.parentId);
                editorParentLink.style.display = 'inline-flex';
                editorParentLink.innerHTML = `<i class="fa-solid fa-link"></i> Clip from: ${parent ? parent.title : 'Unknown'}`;
            } else {
                editorParentLink.style.display = 'none';
            }

            btnCreateClips.style.display = isLong ? 'inline-flex' : 'none';
            btnMarkPublished.style.display = (cardData.status === 'col-ready') ? 'inline-flex' : 'none';
            formTitle.textContent = 'Edit: ' + (cardData.title || '');
            btnDeleteScript.style.display = 'block';
        } else {
            fId.value = '';
            fParentId.value = '';
            fTitle.value = '';
            fDate.value = todayISO;
            fFormat.value = 'short';
            fPillar.value = '';
            fPriority.value = 'medium';
            fStatus.value = 'col-idea';

            const ws = getWs();
            pChecks.forEach(chk => {
                chk.disabled = false;
                chk.checked = ws.brand.platformPriority.includes(chk.value);
            });

            fRefScript.value = '';
            fScript.value = '';
            renderStoryboard([]);
            renderDynamicChecklist('short', {});

            vpCaption.value = '';
            vpHashtags.value = ws.brand.defaultHashtags || '';
            vpThumbnail.value = '';
            vpSeoTitle.value = '';
            vpSeoDesc.value = '';
            vpSeoTags.value = '';

            seoFields.style.display = 'none';
            editorFormatBadge.textContent = '⚡ Short Video';
            editorFormatBadge.style.background = 'rgba(249,168,37,0.15)';
            editorFormatBadge.style.color = '#F57F17';
            editorParentLink.style.display = 'none';
            btnCreateClips.style.display = 'none';
            btnMarkPublished.style.display = 'none';
            formTitle.textContent = 'Draft New Script';
            btnDeleteScript.style.display = 'none';
        }
    }

    // Close Editor
    document.getElementById('btn-close-editor').addEventListener('click', () => fullscreenEditor.classList.remove('active'));

    // Click Card to Edit
    function attachClickEvent(cardEl, cardData) {
        cardEl.addEventListener('click', () => openEditor(cardData));
    }

    // Create New
    document.getElementById('btn-create-new').addEventListener('click', () => openEditor());

    // Save
    document.getElementById('btn-save-script').addEventListener('click', () => {
        if (!fTitle.value.trim()) { alert('Vui lòng nhập tiêu đề video!'); return; }

        const plats = Array.from(pChecks).filter(c => c.checked).map(c => c.value);
        if (plats.length === 0) plats.push('tiktok');

        const storyboard = Array.from(storyboardRows.children).map(row => ({
            visual: row.querySelector('.s-visual').value,
            audio: row.querySelector('.s-audio').value
        }));

        const checklist = {};
        document.querySelectorAll('.chk-dynamic').forEach(chk => {
            checklist[chk.dataset.step] = chk.checked;
        });

        let finalStatus = fStatus.value || 'col-idea';

        // Auto-advance if all done
        const allDone = Object.values(checklist).length > 0 && Object.values(checklist).every(Boolean);
        const statusOrder = ['col-idea', 'col-script', 'col-storyboard', 'col-production', 'col-ready', 'col-published'];
        const idx = statusOrder.indexOf(finalStatus);
        if (allDone && idx < statusOrder.length - 1) {
            const next = statusOrder[idx + 1];
            const names = { 'col-idea': 'Idea', 'col-script': 'Script', 'col-storyboard': 'Storyboard', 'col-production': 'Production', 'col-ready': 'Ready to Post', 'col-published': 'Published' };
            if (confirm(`🎉 Tất cả checklist hoàn thành! Chuyển sang "${names[next]}"?`)) finalStatus = next;
        }

        const cardObj = {
            id: fId.value || 'card-' + Date.now(),
            title: fTitle.value,
            date: fDate.value || todayISO,
            format: fFormat.value,
            platforms: plats,
            status: finalStatus,
            priority: fPriority.value || 'medium',
            pillar: fPillar.value || '',
            parentId: fParentId.value || null,
            refScript: fRefScript.value,
            scriptText: fScript.value,
            storyboard,
            checklist,
            viralPackage: {
                caption: vpCaption.value,
                hashtags: vpHashtags.value,
                thumbnail: vpThumbnail.value,
                seoTitle: vpSeoTitle.value,
                seoDesc: vpSeoDesc.value,
                seoTags: vpSeoTags.value
            }
        };

        let wasNotReady = true;
        if (fId.value) {
            const i = cardsData.findIndex(c => c.id === fId.value);
            if (i > -1) { wasNotReady = cardsData[i].status !== 'col-ready'; cardsData[i] = cardObj; }
        } else {
            cardsData.push(cardObj);
        }

        saveData();
        renderBoard();
        fullscreenEditor.classList.remove('active');

        if (finalStatus === 'col-ready' && wasNotReady) {
            launchConfetti();
            const readyCol = document.getElementById('col-ready');
            if (readyCol) { readyCol.classList.add('celebrating'); setTimeout(() => readyCol.classList.remove('celebrating'), 3000); }
        }

        // Auto-add to Content Bank when saved as Published
        if (finalStatus === 'col-published') {
            autoAddToPublished(cardObj);
        }
    });

    // Delete
    btnDeleteScript.addEventListener('click', () => {
        if (fId.value && confirm('Xóa kịch bản này?')) {
            cardsData = cardsData.filter(c => c.id !== fId.value);
            saveData(); renderBoard(); fullscreenEditor.classList.remove('active');
        }
    });

    // Mark Published — moves card to col-published + adds to Content Bank
    btnMarkPublished.addEventListener('click', () => {
        const cardId = fId.value;
        const card = cardsData.find(c => c.id === cardId);
        if (!card) return;
        
        // Move card to Published status
        card.status = 'col-published';
        fStatus.value = 'col-published';
        
        // Add to Content Bank
        autoAddToPublished(card);
        
        saveData();
        renderBoard();
        renderContentBank();
        alert(`✅ "${card.title}" đã chuyển sang Published và thêm vào Content Bank!`);
        
        // Update button visibility
        btnMarkPublished.style.display = 'none';
    });

    // Helper: Auto-add card to Content Bank published list (avoids duplicates)
    function autoAddToPublished(card) {
        // Check if already added
        const existing = contentBankData.published.find(p => p.cardId === card.id);
        if (existing) return;
        
        const plats = card.platforms || ['tiktok'];
        plats.forEach(p => {
            contentBankData.published.push({
                id: 'pub-' + Date.now() + Math.random().toString(36).substring(2, 7),
                title: card.title,
                platform: p,
                publishedDate: todayISO,
                views: 0,
                notes: '',
                status: 'average',
                cardId: card.id
            });
        });
        saveContentBank(contentBankData);
    }

    // ============================================================
    // 8. CREATE CLIPS MODAL
    // ============================================================
    const modalCreateClips = document.getElementById('modal-create-clips');
    const clipsParentId = document.getElementById('clips-parent-id');
    const clipsCount = document.getElementById('clips-count');
    const clipsTitleList = document.getElementById('clips-title-list');

    btnCreateClips.addEventListener('click', () => {
        const parentCard = cardsData.find(c => c.id === fId.value);
        if (!parentCard) return;
        clipsParentId.value = parentCard.id;
        clipsCount.value = 3;
        renderClipsTitleInputs(parentCard.title, 3);
        modalCreateClips.style.display = 'flex';
    });

    clipsCount.addEventListener('input', () => {
        const parentCard = cardsData.find(c => c.id === clipsParentId.value);
        renderClipsTitleInputs(parentCard ? parentCard.title : '', parseInt(clipsCount.value) || 1);
    });

    function renderClipsTitleInputs(parentTitle, count) {
        clipsTitleList.innerHTML = '';
        for (let i = 1; i <= count; i++) {
            const row = document.createElement('div');
            row.className = 'clip-input-row';
            row.innerHTML = `
                <span class="clip-num">#${i}</span>
                <input type="text" class="clip-title-input" value="Clip ${i}: ${parentTitle}" placeholder="Tên clip...">
            `;
            clipsTitleList.appendChild(row);
        }
    }

    document.getElementById('btn-confirm-clips').addEventListener('click', () => {
        const parentId = clipsParentId.value;
        const titles = Array.from(clipsTitleList.querySelectorAll('.clip-title-input')).map(i => i.value.trim()).filter(Boolean);
        const ws = getWs();

        titles.forEach((title, idx) => {
            const newCard = {
                id: 'card-' + Date.now() + '-' + idx,
                title,
                date: todayISO,
                format: 'short',
                platforms: ws.brand.platformPriority.filter(p => p !== 'youtube'),
                status: 'col-idea',
                priority: 'medium',
                pillar: cardsData.find(c => c.id === parentId)?.pillar || '',
                parentId,
                refScript: `Clip from: ${cardsData.find(c => c.id === parentId)?.title || ''}`,
                scriptText: '',
                storyboard: [],
                checklist: {},
                viralPackage: { caption: '', hashtags: ws.brand.defaultHashtags, thumbnail: '', seoTitle: '', seoDesc: '', seoTags: '' }
            };
            // Init checklist from short template
            ws.checklistShort.forEach(s => { newCard.checklist[s] = false; });
            cardsData.push(newCard);
        });

        saveData();
        renderBoard();
        modalCreateClips.style.display = 'none';
        alert(`✂️ Đã tạo ${titles.length} clips!`);
    });

    document.getElementById('btn-close-clips-modal').addEventListener('click', () => modalCreateClips.style.display = 'none');
    document.getElementById('btn-cancel-clips').addEventListener('click', () => modalCreateClips.style.display = 'none');

    // ============================================================
    // 9. DASHBOARD (Command Center — Real Data)
    // ============================================================
    const dashboardGrid = document.getElementById('dashboard-grid');
    let pipelineChartInstance = null;

    function updateDashboardStats() {
        if (!dashboardGrid) return;

        const total = cardsData.length;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const todayStr = today.toISOString().split('T')[0];

        // Count actionable stats from real data
        const overdueCards = cardsData.filter(c => {
            if (!c.date || c.status === 'col-ready' || c.status === 'col-published') return false;
            return new Date(c.date + 'T00:00:00') < today;
        });
        const todayCards = cardsData.filter(c => c.date === todayStr);
        const inProgress = cardsData.filter(c => c.status !== 'col-idea' && c.status !== 'col-ready' && c.status !== 'col-published');
        const ready = cardsData.filter(c => c.status === 'col-ready');
        const published = cardsData.filter(c => c.status === 'col-published');

        dashboardGrid.innerHTML = `
            <div class="stat-card" style="border-left: 4px solid #4D8BF5;">
                <div class="stat-icon" style="color: #4D8BF5; background: rgba(77, 139, 245, 0.12);"><i class="fa-solid fa-calendar-day"></i></div>
                <div class="stat-details"><h3>Hôm nay</h3><p class="stat-number">${todayCards.length}</p></div>
            </div>
            <div class="stat-card ${overdueCards.length > 0 ? 'stat-card-alert' : ''}" style="border-left: 4px solid ${overdueCards.length > 0 ? '#FF4D4D' : '#FFAB40'};">
                <div class="stat-icon" style="color: ${overdueCards.length > 0 ? '#FF4D4D' : '#FFAB40'}; background: ${overdueCards.length > 0 ? 'rgba(255,77,77,0.12)' : 'rgba(255,171,64,0.12)'};"><i class="fa-solid fa-triangle-exclamation"></i></div>
                <div class="stat-details"><h3>Quá hạn</h3><p class="stat-number">${overdueCards.length}</p></div>
            </div>
            <div class="stat-card" style="border-left: 4px solid #7F5AF0;">
                <div class="stat-icon" style="color: #7F5AF0; background: rgba(127,90,240,0.12);"><i class="fa-solid fa-spinner"></i></div>
                <div class="stat-details"><h3>Đang làm</h3><p class="stat-number">${inProgress.length}</p></div>
            </div>
            <div class="stat-card" style="border-left: 4px solid #2CB67D;">
                <div class="stat-icon" style="color: #2CB67D; background: rgba(44,182,125,0.12);"><i class="fa-solid fa-check-double"></i></div>
                <div class="stat-details"><h3>Sẵn sàng đăng</h3><p class="stat-number">${ready.length}<span class="stat-sub"> / ${total}</span></p></div>
            </div>
            <div class="stat-card" style="border-left: 4px solid #A78BFA;">
                <div class="stat-icon" style="color: #A78BFA; background: rgba(167,139,250,0.12);"><i class="fa-solid fa-paper-plane"></i></div>
                <div class="stat-details"><h3>Đã đăng</h3><p class="stat-number">${published.length}</p></div>
            </div>
        `;

        renderPipelineChart();
        renderDashDeadlines();
        renderDashWeekPreview();
    }

    // --- Production Pipeline Chart (Real Data) ---
    function renderPipelineChart() {
        const ctx = document.getElementById('pipeline-chart');
        if (!ctx || typeof Chart === 'undefined') return;

        const stages = [
            { label: 'Idea', col: 'col-idea', color: '#FFCA28' },
            { label: 'Script', col: 'col-script', color: '#A78BFA' },
            { label: 'Storyboard', col: 'col-storyboard', color: '#4D8BF5' },
            { label: 'Production', col: 'col-production', color: '#7F5AF0' },
            { label: 'Ready', col: 'col-ready', color: '#2CB67D' },
            { label: 'Published', col: 'col-published', color: '#A78BFA' }
        ];

        const counts = stages.map(s => cardsData.filter(c => c.status === s.col).length);
        const colors = stages.map(s => s.color);
        const labels = stages.map(s => s.label);

        if (pipelineChartInstance) pipelineChartInstance.destroy();
        pipelineChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Videos',
                    data: counts,
                    backgroundColor: colors.map(c => c + '30'),
                    borderColor: colors,
                    borderWidth: 2,
                    borderRadius: 8,
                    barPercentage: 0.6
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1A1929',
                        borderColor: '#2A2940',
                        borderWidth: 1,
                        titleColor: '#FFFFFE',
                        bodyColor: '#A7A2C3',
                        callbacks: {
                            label: ctx => `${ctx.parsed.x} video${ctx.parsed.x !== 1 ? 's' : ''}`
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { stepSize: 1, font: { family: 'Outfit' }, color: '#A7A2C3' },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { font: { family: 'Outfit', weight: '600', size: 13 }, color: '#FFFFFE' }
                    }
                }
            }
        });
    }

    // --- Upcoming Deadlines / Attention Needed ---
    function renderDashDeadlines() {
        const container = document.getElementById('dash-deadlines');
        if (!container) return;

        const today = new Date(); today.setHours(0, 0, 0, 0);
        const soon = new Date(today); soon.setDate(soon.getDate() + 3);

        // Get overdue + due-soon cards, sorted by date
        const urgent = cardsData
            .filter(c => {
                if (!c.date || c.status === 'col-ready' || c.status === 'col-published') return false;
                const d = new Date(c.date + 'T00:00:00');
                return d <= soon;
            })
            .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

        if (!urgent.length) {
            container.innerHTML = '<div class="dash-empty"><i class="fa-solid fa-circle-check" style="color: #2E7D32; font-size: 1.5rem;"></i><p>Không có deadline gấp!</p></div>';
            return;
        }

        container.innerHTML = urgent.map(card => {
            const d = new Date(card.date + 'T00:00:00');
            const isOverdue = d < today;
            const isToday = card.date === today.toISOString().split('T')[0];
            let badge = '', badgeClass = '';
            if (isOverdue) { badge = 'Quá hạn'; badgeClass = 'overdue'; }
            else if (isToday) { badge = 'Hôm nay'; badgeClass = 'today'; }
            else { badge = d.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'short' }); badgeClass = 'soon'; }

            const stageNames = { 'col-idea': 'Idea', 'col-script': 'Script', 'col-storyboard': 'Storyboard', 'col-production': 'Production', 'col-ready': 'Ready', 'col-published': 'Published' };
            const priorityEmoji = { high: '🔥', medium: '⚡', low: '💧' };

            return `<div class="dash-deadline-item ${badgeClass}" data-card-id="${card.id}">
                <div class="ddi-left">
                    <span class="ddi-priority">${priorityEmoji[card.priority] || '⚡'}</span>
                    <div class="ddi-info">
                        <span class="ddi-title">${card.title}</span>
                        <span class="ddi-meta">${stageNames[card.status] || card.status}</span>
                    </div>
                </div>
                <span class="ddi-badge ${badgeClass}">${badge}</span>
            </div>`;
        }).join('');

        // Click to open editor
        container.querySelectorAll('.dash-deadline-item').forEach(el => {
            el.addEventListener('click', () => {
                const card = cardsData.find(c => c.id === el.dataset.cardId);
                if (card) openEditor(card);
            });
        });
    }

    // --- This Week Preview ---
    function renderDashWeekPreview() {
        const container = document.getElementById('dash-week-preview');
        if (!container) return;

        const today = new Date(); today.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(today);
        startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay() + 1); // Monday
        
        const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
        let html = '';

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const isToday = dateStr === today.toISOString().split('T')[0];
            const isPast = d < today;
            const dayCards = cardsData.filter(c => c.date === dateStr);

            html += `<div class="week-day-col ${isToday ? 'is-today' : ''} ${isPast && !isToday ? 'is-past' : ''}">
                <div class="week-day-header">
                    <span class="week-day-name">${dayNames[i]}</span>
                    <span class="week-day-date">${d.getDate()}/${d.getMonth() + 1}</span>
                </div>
                <div class="week-day-cards">`;

            if (dayCards.length === 0) {
                html += `<div class="week-day-empty">—</div>`;
            } else {
                dayCards.forEach(card => {
                    const plats = card.platforms || ['tiktok'];
                    const tagsHtml = plats.map(p => `<span class="tag ${p}" style="font-size: 0.55rem; padding: 1px 5px;">${platformNames[p] || p}</span>`).join('');
                    const priorityEmoji = { high: '🔥', medium: '⚡', low: '💧' };
                    html += `<div class="week-card-mini" data-card-id="${card.id}">
                        <div class="wcm-title">${priorityEmoji[card.priority] || ''} ${card.title}</div>
                        <div class="wcm-tags">${tagsHtml}</div>
                    </div>`;
                });
            }

            html += `</div></div>`;
        }

        container.innerHTML = html;

        // Click to open editor
        container.querySelectorAll('.week-card-mini').forEach(el => {
            el.addEventListener('click', () => {
                const card = cardsData.find(c => c.id === el.dataset.cardId);
                if (card) openEditor(card);
            });
        });
    }

    // ============================================================
    // 10. SCHEDULE
    // ============================================================
    const defaultSchedule = [
        { time: '09:00 - 16:00', task: 'Content Creation (Filming & Editing)' },
        { time: '16:00 - 18:00', task: 'Research & Scripting' },
        { time: '19:00 - 21:00', task: 'Engagement & Community' }
    ];

    let scheduleData = JSON.parse(localStorage.getItem('creatorHubSchedule')) || defaultSchedule;
    let isEditingSchedule = false;

    function renderSchedule() {
        const listEl = document.getElementById('schedule-list');
        const editBtn = document.getElementById('btn-edit-schedule');
        listEl.innerHTML = '';

        if (isEditingSchedule) {
            editBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save';
            editBtn.classList.remove('btn-secondary'); editBtn.classList.add('btn-primary');
            scheduleData.forEach((item, index) => {
                const li = document.createElement('li');
                li.style.display = 'flex'; li.style.gap = '10px';
                li.innerHTML = `
                    <input type="text" style="width: 140px; padding: 6px; border: 1px solid var(--border-color); border-radius: 6px; font-family: var(--font-family);" value="${item.time}" data-index="${index}" data-field="time">
                    <input type="text" style="flex: 1; padding: 6px; border: 1px solid var(--border-color); border-radius: 6px; font-family: var(--font-family);" value="${item.task}" data-index="${index}" data-field="task">
                    <button class="btn-delete-schedule" data-index="${index}" style="background:none; border:none; color: var(--primary-hover); cursor:pointer; font-size: 1.1rem;"><i class="fa-solid fa-trash"></i></button>
                `;
                listEl.appendChild(li);
            });
            const addLi = document.createElement('li');
            addLi.style.borderBottom = 'none';
            addLi.innerHTML = `<button id="btn-add-schedule-row" style="background:none; border:none; color: var(--accent-color); cursor:pointer; font-weight: 600; font-size: 1rem;"><i class="fa-solid fa-plus"></i> Add Row</button>`;
            listEl.appendChild(addLi);
            document.querySelectorAll('.btn-delete-schedule').forEach(btn => {
                btn.addEventListener('click', e => { scheduleData.splice(e.currentTarget.getAttribute('data-index'), 1); renderSchedule(); });
            });
            document.getElementById('btn-add-schedule-row').addEventListener('click', () => { scheduleData.push({ time: '00:00', task: 'New Task' }); renderSchedule(); });
            listEl.querySelectorAll('input').forEach(input => {
                input.addEventListener('change', e => { scheduleData[e.target.getAttribute('data-index')][e.target.getAttribute('data-field')] = e.target.value; });
            });
        } else {
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i> Edit';
            editBtn.classList.add('btn-secondary'); editBtn.classList.remove('btn-primary');
            scheduleData.forEach(item => {
                const li = document.createElement('li');
                li.innerHTML = `<span class="time">${item.time}</span> <span class="task">${item.task}</span>`;
                listEl.appendChild(li);
            });
        }
    }

    document.getElementById('btn-edit-schedule').addEventListener('click', () => {
        if (isEditingSchedule) localStorage.setItem('creatorHubSchedule', JSON.stringify(scheduleData));
        isEditingSchedule = !isEditingSchedule;
        renderSchedule();
    });

    // ============================================================
    // 11. CALENDAR
    // ============================================================
    const calendarGrid = document.getElementById('calendar-grid');
    const calendarMonthYear = document.getElementById('calendar-month-year');
    let currentCalDate = new Date();

    function renderCalendar() {
        if (!calendarGrid) return;
        calendarGrid.innerHTML = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="calendar-day-header">${d}</div>`).join('');
        const year = currentCalDate.getFullYear(), month = currentCalDate.getMonth();
        const firstDay = new Date(year, month, 1), lastDay = new Date(year, month + 1, 0);
        if (calendarMonthYear) calendarMonthYear.textContent = firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const today = new Date(), isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

        // Only show Ready to Post cards
        const readyCards = cardsData.filter(c => c.status === 'col-ready');

        for (let i = 0; i < firstDay.getDay(); i++) calendarGrid.insertAdjacentHTML('beforeend', '<div class="calendar-day empty"></div>');

        for (let d = 1; d <= lastDay.getDate(); d++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'calendar-day' + (isCurrentMonth && d === today.getDate() ? ' today' : '');
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            dayDiv.setAttribute('data-date', dateStr);
            dayDiv.innerHTML = `<span class="day-number">${d}</span>`;

            // Drag-drop: make day cell a drop zone
            dayDiv.addEventListener('dragover', (e) => {
                e.preventDefault();
                dayDiv.classList.add('drag-over');
            });
            dayDiv.addEventListener('dragleave', () => {
                dayDiv.classList.remove('drag-over');
            });
            dayDiv.addEventListener('drop', (e) => {
                e.preventDefault();
                dayDiv.classList.remove('drag-over');
                const cardId = e.dataTransfer.getData('text/plain');
                const card = cardsData.find(c => c.id === cardId);
                if (card) {
                    card.date = dateStr;
                    saveData();
                    renderCalendar();
                    // Also refresh dashboard week preview
                    renderDashWeekPreview();
                }
            });

            readyCards.filter(c => c.date === dateStr).forEach(card => {
                const platforms = card.platforms || ['tiktok'];
                const eventDiv = document.createElement('div');
                eventDiv.className = 'calendar-event-card';
                eventDiv.setAttribute('draggable', 'true');
                eventDiv.setAttribute('data-card-id', card.id);
                const tagsHtml = platforms.map(p => `<span class="tag ${p}">${platformNames[p] || p}</span>`).join('');
                eventDiv.innerHTML = `<div class="cal-card-title">${card.title || 'Untitled'}</div><div class="cal-card-platforms">${tagsHtml}</div>`;
                eventDiv.title = `${card.title} — Kéo để đổi lịch`;

                // Drag start
                eventDiv.addEventListener('dragstart', (e) => {
                    e.dataTransfer.setData('text/plain', card.id);
                    e.dataTransfer.effectAllowed = 'move';
                    setTimeout(() => eventDiv.classList.add('dragging'), 0);
                });
                eventDiv.addEventListener('dragend', () => {
                    eventDiv.classList.remove('dragging');
                    // Remove all drag-over highlights
                    document.querySelectorAll('.calendar-day.drag-over').forEach(el => el.classList.remove('drag-over'));
                });

                // Click to open editor
                eventDiv.addEventListener('click', e => { e.stopPropagation(); openEditor(card); });
                dayDiv.appendChild(eventDiv);
            });
            calendarGrid.appendChild(dayDiv);
        }

        const totalCells = firstDay.getDay() + lastDay.getDate();
        const remainder = totalCells % 7;
        if (remainder !== 0) for (let i = 0; i < (7 - remainder); i++) calendarGrid.insertAdjacentHTML('beforeend', '<div class="calendar-day empty"></div>');
    }

    document.getElementById('btn-prev-month')?.addEventListener('click', () => { currentCalDate.setMonth(currentCalDate.getMonth() - 1); renderCalendar(); });
    document.getElementById('btn-next-month')?.addEventListener('click', () => { currentCalDate.setMonth(currentCalDate.getMonth() + 1); renderCalendar(); });
    document.getElementById('btn-today')?.addEventListener('click', () => { currentCalDate = new Date(); renderCalendar(); });

    // ============================================================
    // 12. INSPIRATION HUB
    // ============================================================
    const competitorGrid = document.getElementById('competitor-grid');
    const dream100Tbody = document.getElementById('dream100-tbody');
    const modalAddChannels = document.getElementById('modal-add-channels');
    const taChannelUrls = document.getElementById('ta-channel-urls');

    document.getElementById('btn-add-channels')?.addEventListener('click', () => { taChannelUrls.value = ''; modalAddChannels.style.display = 'flex'; });
    document.getElementById('btn-close-channels')?.addEventListener('click', () => modalAddChannels.style.display = 'none');
    document.getElementById('btn-cancel-channels')?.addEventListener('click', () => modalAddChannels.style.display = 'none');

    document.getElementById('btn-save-channels')?.addEventListener('click', () => {
        const urls = taChannelUrls.value.split('\n').map(u => u.trim()).filter(Boolean);
        if (!urls.length) { alert('Enter at least one URL.'); return; }
        urls.forEach(url => {
            let platform = 'unknown';
            if (url.includes('tiktok.com')) platform = 'tiktok';
            else if (url.includes('youtube.com') || url.includes('youtu.be')) platform = 'youtube';
            else if (url.includes('facebook.com')) platform = 'facebook';
            else if (url.includes('instagram.com')) platform = 'instagram';
            competitorsData.push({ id: 'comp-' + Date.now() + Math.random().toString(36).substr(2, 9), url, name: '@' + (url.split('@')[1] || url.split('/').pop() || 'Unknown'), platform });
        });
        saveCompetitors(competitorsData);
        renderCompetitors();
        modalAddChannels.style.display = 'none';
    });

    function renderCompetitors() {
        if (!competitorGrid) return;
        competitorGrid.innerHTML = '';
        if (!competitorsData.length) {
            competitorGrid.innerHTML = `
                <div class="inspo-empty-state">
                    <div class="inspo-empty-icon"><i class="fa-solid fa-satellite-dish"></i></div>
                    <h3>Chưa có kênh nào được theo dõi</h3>
                    <p>Thêm URL kênh đối thủ để bắt đầu phân tích nội dung viral trong ngách của bạn</p>
                    <button class="btn-primary inspo-empty-cta" id="btn-empty-add-channels"><i class="fa-solid fa-plus"></i> Thêm kênh đầu tiên</button>
                </div>`;
            document.getElementById('btn-empty-add-channels')?.addEventListener('click', () => {
                document.getElementById('btn-add-channels').click();
            });
            return;
        }

        competitorsData.forEach(comp => {
            const pi = { tiktok: '<i class="fa-brands fa-tiktok"></i>', youtube: '<i class="fa-brands fa-youtube" style="color:#FF0000;"></i>', facebook: '<i class="fa-brands fa-facebook" style="color:#1877F2;"></i>', instagram: '<i class="fa-brands fa-instagram" style="color:#E1306C;"></i>' }[comp.platform] || '<i class="fa-solid fa-globe"></i>';
            const card = document.createElement('div');
            card.className = 'competitor-card';
            card.innerHTML = `
                <div class="competitor-card-header"><h3>${comp.name}</h3><span style="font-size: 1.2rem;">${pi}</span></div>
                <a href="${comp.url}" target="_blank" style="font-size: 0.8rem; color: var(--primary-color); word-break: break-all;">${comp.url}</a>
                <div class="competitor-card-actions">
                    <button class="btn-scrape btn-secondary" data-id="${comp.id}" style="padding: 4px 8px; font-size: 0.8rem; flex-grow: 1; margin-right: 8px;"><i class="fa-solid fa-spider"></i> Scrape (Mock)</button>
                    <button class="btn-del-comp" data-id="${comp.id}" style="background:none; border:none; color: var(--text-muted); cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            card.querySelector('.btn-del-comp').addEventListener('click', () => {
                if (confirm('Delete?')) { competitorsData = competitorsData.filter(c => c.id !== comp.id); saveCompetitors(competitorsData); renderCompetitors(); }
            });
            card.querySelector('.btn-scrape').addEventListener('click', async (e) => {
                const btn = e.currentTarget; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Fetching...'; btn.disabled = true;
                await new Promise(r => setTimeout(r, 1500));
                for (let i = 0; i < 2; i++) {
                    const views = Math.floor(Math.random() * 500000) + 10000;
                    const daysAgo = Math.floor(Math.random() * 30) + 1;
                    dream100Data.push({ id: 'vid-' + Date.now() + Math.random().toString(36).substr(2, 5), compId: comp.id, platform: comp.platform, title: `${comp.name} - Viral Hook ${Math.floor(Math.random() * 100)}...`, url: comp.url, postDate: new Date(Date.now() - daysAgo * 864e5).toISOString(), views, engagement: (Math.random() * 15 + 2).toFixed(1) + '%', vph: comp.platform === 'youtube' ? Math.floor(views / (daysAgo * 24)) : null });
                }
                saveDream100(dream100Data); renderDream100();
                btn.innerHTML = '<i class="fa-solid fa-check"></i> Done';
                setTimeout(() => { btn.innerHTML = '<i class="fa-solid fa-spider"></i> Scrape (Mock)'; btn.disabled = false; }, 2000);
            });
            competitorGrid.appendChild(card);
        });
    }

    function renderDream100() {
        if (!dream100Tbody) return;
        const dream100Content = document.getElementById('dream100-content');
        dream100Tbody.innerHTML = '';
        if (!dream100Data.length) {
            if (dream100Content) {
                dream100Content.innerHTML = `
                    <div class="inspo-empty-state">
                        <div class="inspo-empty-icon" style="color: #E65100;"><i class="fa-solid fa-fire-flame-curved"></i></div>
                        <h3>Chưa có video nào trong Dream 100</h3>
                        <p>Scrape dữ liệu từ kênh đối thủ hoặc thêm video thủ công để xây dựng thư viện ý tưởng viral</p>
                        <div style="display: flex; gap: 10px; justify-content: center;">
                            <button class="btn-secondary inspo-empty-cta" id="btn-empty-scrape" style="font-size: 0.85rem;"><i class="fa-solid fa-spider"></i> Scrape từ kênh</button>
                            <button class="btn-primary inspo-empty-cta" id="btn-empty-add-video" style="font-size: 0.85rem;"><i class="fa-solid fa-plus"></i> Thêm video</button>
                        </div>
                    </div>`;
                document.getElementById('btn-empty-add-video')?.addEventListener('click', () => {
                    document.getElementById('btn-add-dream100').click();
                });
                document.getElementById('btn-empty-scrape')?.addEventListener('click', () => {
                    if (!competitorsData.length) { alert('Hãy thêm kênh đối thủ trước!'); return; }
                    document.querySelector('.btn-scrape')?.click();
                });
            }
            return;
        }
        // Restore table if was replaced by empty state
        if (dream100Content && !dream100Content.querySelector('.dream100-table-container')) {
            dream100Content.innerHTML = `
                <div class="dream100-table-container">
                    <table class="dream100-table">
                        <thead><tr>
                            <th>Platform</th><th>Video Details</th><th>Post Date</th>
                            <th>Views</th><th>Engagement</th><th>VPH <span style="font-size: 0.7rem; font-weight: normal;">(YT)</span></th><th>Action</th>
                        </tr></thead>
                        <tbody id="dream100-tbody"></tbody>
                    </table>
                </div>`;
            // Re-reference tbody after DOM rebuild
            const newTbody = document.getElementById('dream100-tbody');
            if (!newTbody) return;
            renderDream100DataRows(newTbody);
            return;
        }
        renderDream100DataRows(dream100Tbody);
    }

    function renderDream100DataRows(tbody) {
        tbody.innerHTML = '';
        dream100Data.sort((a, b) => b.views - a.views).forEach(vid => {
            const tr = document.createElement('tr');
            const pi = { tiktok: '<i class="fa-brands fa-tiktok"></i>', youtube: '<i class="fa-brands fa-youtube" style="color:#FF0000;"></i>', facebook: '<i class="fa-brands fa-facebook" style="color:#1877F2;"></i>', instagram: '<i class="fa-brands fa-instagram" style="color:#E1306C;"></i>' }[vid.platform] || '<i class="fa-solid fa-globe"></i>';
            let vphBadge = '<span class="vph-na">N/A</span>';
            if (vid.platform === 'youtube' && vid.vph !== null) {
                vphBadge = `<span class="vph-badge ${vid.vph > 500 ? 'vph-high' : vid.vph > 100 ? 'vph-med' : 'vph-low'}">${vid.vph.toLocaleString()} /hr</span>`;
            }
            tr.innerHTML = `
                <td style="text-align: center; font-size: 1.2rem;">${pi}</td>
                <td><strong>${vid.title}</strong><br><a href="${vid.url}" target="_blank" style="font-size: 0.75rem; color: var(--primary-color);">${vid.url}</a></td>
                <td>${new Date(vid.postDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                <td><strong>${vid.views.toLocaleString()}</strong></td>
                <td>${vid.engagement}</td>
                <td>${vphBadge}</td>
                <td>
                    <button class="btn-use-vid btn-primary" style="padding: 4px 8px; font-size: 0.8rem; margin-right: 5px;">Use</button>
                    <button class="btn-del-vid" style="background:none; border:none; color: var(--text-muted); cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tr.querySelector('.btn-use-vid').addEventListener('click', () => {
                openEditor(null);
                fTitle.value = 'Remix: ' + vid.title;
                fRefScript.value = 'URL: ' + vid.url + '\nOriginal: ' + vid.title + '\nViews: ' + vid.views.toLocaleString();
                fFormat.value = vid.platform === 'youtube' ? 'long' : 'short';
                fFormat.dispatchEvent(new Event('change'));
                pChecks.forEach(chk => { if (!chk.disabled) chk.checked = (chk.value === vid.platform); });
            });
            tr.querySelector('.btn-del-vid').addEventListener('click', () => {
                if (confirm('Delete?')) { dream100Data = dream100Data.filter(d => d.id !== vid.id); saveDream100(dream100Data); renderDream100(); }
            });
            tbody.appendChild(tr);
        });
    }

    // --- Add Dream 100 Video Modal ---
    const modalAddDream100 = document.getElementById('modal-add-dream100');
    const d100Url = document.getElementById('d100-url');
    const d100Title = document.getElementById('d100-title');
    const d100Platform = document.getElementById('d100-platform');
    const d100Date = document.getElementById('d100-date');
    const d100Views = document.getElementById('d100-views');
    const d100Engagement = document.getElementById('d100-engagement');
    const d100Notes = document.getElementById('d100-notes');
    const d100PlatformHint = document.getElementById('d100-platform-hint');

    function detectPlatformFromUrl(url) {
        if (url.includes('tiktok.com')) return 'tiktok';
        if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
        if (url.includes('facebook.com') || url.includes('fb.watch')) return 'facebook';
        if (url.includes('instagram.com')) return 'instagram';
        return null;
    }

    const platformHintLabels = {
        tiktok: { text: '<i class="fa-brands fa-tiktok"></i> TikTok detected', color: '#000' },
        youtube: { text: '<i class="fa-brands fa-youtube"></i> YouTube detected', color: '#FF0000' },
        facebook: { text: '<i class="fa-brands fa-facebook"></i> Facebook detected', color: '#1877F2' },
        instagram: { text: '<i class="fa-brands fa-instagram"></i> Instagram detected', color: '#E1306C' }
    };

    // Auto-detect platform when URL changes
    d100Url?.addEventListener('input', () => {
        const detected = detectPlatformFromUrl(d100Url.value);
        if (detected) {
            d100Platform.value = detected;
            const hint = platformHintLabels[detected];
            d100PlatformHint.innerHTML = hint.text;
            d100PlatformHint.style.color = hint.color;
            d100PlatformHint.style.display = 'block';
        } else {
            d100PlatformHint.style.display = 'none';
        }
    });

    // Open modal
    document.getElementById('btn-add-dream100')?.addEventListener('click', () => {
        if (d100Url) d100Url.value = '';
        if (d100Title) d100Title.value = '';
        if (d100Platform) d100Platform.value = 'tiktok';
        if (d100Date) d100Date.value = todayISO;
        if (d100Views) d100Views.value = '';
        if (d100Engagement) d100Engagement.value = '';
        if (d100Notes) d100Notes.value = '';
        if (d100PlatformHint) d100PlatformHint.style.display = 'none';
        if (modalAddDream100) modalAddDream100.style.display = 'flex';
    });

    // Save video
    document.getElementById('btn-save-dream100')?.addEventListener('click', () => {
        const title = d100Title.value.trim();
        if (!title) { alert('Vui lòng nhập tiêu đề video!'); return; }

        const platform = d100Platform.value;
        const views = parseInt(d100Views.value) || 0;
        const postDateStr = d100Date.value || todayISO;

        // Calculate VPH for YouTube
        let vph = null;
        if (platform === 'youtube' && views > 0) {
            const postDate = new Date(postDateStr + 'T00:00:00');
            const now = new Date();
            const hoursElapsed = Math.max(1, Math.ceil((now - postDate) / (1000 * 60 * 60)));
            vph = Math.floor(views / hoursElapsed);
        }

        dream100Data.push({
            id: 'vid-' + Date.now() + Math.random().toString(36).substring(2, 7),
            compId: null,
            platform,
            title,
            url: d100Url.value.trim() || '',
            postDate: new Date(postDateStr + 'T00:00:00').toISOString(),
            views,
            engagement: (parseFloat(d100Engagement.value) || 0).toFixed(1) + '%',
            vph,
            notes: d100Notes.value.trim() || ''
        });

        saveDream100(dream100Data);
        renderDream100();
        if (modalAddDream100) modalAddDream100.style.display = 'none';
    });

    // Close/Cancel modal
    document.getElementById('btn-close-dream100-modal')?.addEventListener('click', () => { if (modalAddDream100) modalAddDream100.style.display = 'none'; });
    document.getElementById('btn-cancel-dream100')?.addEventListener('click', () => { if (modalAddDream100) modalAddDream100.style.display = 'none'; });
    document.getElementById('btn-refresh-dream100')?.addEventListener('click', async () => {
        const icon = document.getElementById('btn-refresh-dream100').querySelector('i');
        icon.classList.add('fa-spin');
        await new Promise(r => setTimeout(r, 1000));
        dream100Data.forEach(v => { v.views += Math.floor(Math.random() * 5000); if (v.platform === 'youtube' && v.vph) v.vph += Math.floor(Math.random() * 5); });
        saveDream100(dream100Data); renderDream100();
        icon.classList.remove('fa-spin');
    });

    // Workflow Guide dismiss
    const guideEl = document.getElementById('inspo-workflow-guide');
    const guideDismissed = localStorage.getItem('ch_inspo_guide_dismissed');
    if (guideDismissed === 'true' && guideEl) guideEl.style.display = 'none';
    document.getElementById('btn-dismiss-guide')?.addEventListener('click', () => {
        if (guideEl) { guideEl.style.display = 'none'; localStorage.setItem('ch_inspo_guide_dismissed', 'true'); }
    });

    // ============================================================
    // 13. CONTENT BANK
    // ============================================================
    const cbTabs = document.querySelectorAll('.cb-tab');
    const cbPanels = document.querySelectorAll('.cb-panel');

    cbTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            cbTabs.forEach(t => t.classList.remove('active'));
            cbPanels.forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`cb-panel-${tab.dataset.cbTab}`).classList.add('active');
        });
    });

    let swipeFilterType = 'all';

    function renderContentBank() {
        renderSwipeFile();
        renderPublishedPosts();
    }

    // --- Swipe File ---
    const swipeGrid = document.getElementById('swipe-grid');
    const typeLabels = { hook: '🪝 Hook', caption: '📝 Caption', hashtag_set: '🏷️ Hashtag Set', script_template: '📜 Script Template' };

    function renderSwipeFile() {
        if (!swipeGrid) return;
        swipeGrid.innerHTML = '';
        const items = swipeFilterType === 'all' ? contentBankData.swipeFile : contentBankData.swipeFile.filter(s => s.type === swipeFilterType);
        if (!items.length) { swipeGrid.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">Chưa có mục nào. Click "Add Entry" để bắt đầu.</p>'; return; }
        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'swipe-card';
            const stars = '★'.repeat(item.rating || 0) + '☆'.repeat(5 - (item.rating || 0));
            card.innerHTML = `
                <div class="swipe-card-actions">
                    <button class="btn-copy-swipe" data-id="${item.id}" title="Copy nội dung"><i class="fa-regular fa-copy"></i></button>
                    <button class="btn-del-swipe" data-id="${item.id}" title="Xóa"><i class="fa-solid fa-trash"></i></button>
                </div>
                <span class="swipe-card-type ${item.type}">${typeLabels[item.type] || item.type}</span>
                <div class="swipe-card-content">${item.content}</div>
                <div class="swipe-card-meta">
                    <span>${item.pillar || 'No pillar'} · ${item.source || 'Unknown'}</span>
                    <span class="swipe-card-stars">${stars}</span>
                </div>
            `;
            card.querySelector('.btn-copy-swipe').addEventListener('click', (e) => {
                navigator.clipboard.writeText(item.content).then(() => {
                    const btn = e.currentTarget;
                    btn.innerHTML = '<i class="fa-solid fa-check"></i>';
                    btn.style.color = '#2E7D32';
                    setTimeout(() => { btn.innerHTML = '<i class="fa-regular fa-copy"></i>'; btn.style.color = ''; }, 1500);
                });
            });
            card.querySelector('.btn-del-swipe').addEventListener('click', () => {
                if (confirm('Xóa?')) { contentBankData.swipeFile = contentBankData.swipeFile.filter(s => s.id !== item.id); saveContentBank(contentBankData); renderSwipeFile(); }
            });
            swipeGrid.appendChild(card);
        });
    }

    document.querySelectorAll('.swipe-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.swipe-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            swipeFilterType = btn.dataset.swipeType;
            renderSwipeFile();
        });
    });

    // Add Swipe Modal
    const modalAddSwipe = document.getElementById('modal-add-swipe');
    let currentSwipeRating = 3;

    document.getElementById('btn-add-swipe')?.addEventListener('click', () => {
        updatePillarDropdowns();
        document.getElementById('swipe-content').value = '';
        document.getElementById('swipe-source').value = '';
        document.getElementById('swipe-type').value = 'hook';
        currentSwipeRating = 3;
        renderStarRating();
        modalAddSwipe.style.display = 'flex';
    });

    function renderStarRating() {
        document.querySelectorAll('#swipe-rating .star').forEach(s => {
            s.classList.toggle('active', parseInt(s.dataset.val) <= currentSwipeRating);
        });
    }

    document.querySelectorAll('#swipe-rating .star').forEach(star => {
        star.addEventListener('click', () => { currentSwipeRating = parseInt(star.dataset.val); renderStarRating(); });
    });

    document.getElementById('btn-save-swipe')?.addEventListener('click', () => {
        const content = document.getElementById('swipe-content').value.trim();
        if (!content) { alert('Nhập nội dung!'); return; }
        contentBankData.swipeFile.push({
            id: 'swipe-' + Date.now(),
            type: document.getElementById('swipe-type').value,
            content,
            source: document.getElementById('swipe-source').value,
            pillar: document.getElementById('swipe-pillar').value,
            rating: currentSwipeRating,
            createdAt: todayISO
        });
        saveContentBank(contentBankData); renderSwipeFile();
        modalAddSwipe.style.display = 'none';
    });

    document.getElementById('btn-close-swipe-modal')?.addEventListener('click', () => modalAddSwipe.style.display = 'none');
    document.getElementById('btn-cancel-swipe')?.addEventListener('click', () => modalAddSwipe.style.display = 'none');

    // --- Published Posts ---
    const publishedTbody = document.getElementById('published-tbody');
    let editingPubId = null; // Track if we're editing an existing post

    function renderPubStatsBar() {
        const bar = document.getElementById('pub-stats-bar');
        if (!bar) return;
        const pubs = contentBankData.published;
        if (!pubs.length) { bar.innerHTML = ''; return; }

        const totalViews = pubs.reduce((s, p) => s + (p.views || 0), 0);
        const topPost = pubs.reduce((best, p) => (p.views || 0) > (best.views || 0) ? p : best, pubs[0]);
        const performing = pubs.filter(p => p.status === 'performing').length;
        const flop = pubs.filter(p => p.status === 'flop').length;

        bar.innerHTML = `
            <div class="pub-stat-item">
                <i class="fa-solid fa-layer-group" style="color: var(--primary-color);"></i>
                <div><span class="pub-stat-value">${pubs.length}</span><span class="pub-stat-label">Tổng bài</span></div>
            </div>
            <div class="pub-stat-item">
                <i class="fa-solid fa-eye" style="color: #1565C0;"></i>
                <div><span class="pub-stat-value">${totalViews.toLocaleString()}</span><span class="pub-stat-label">Tổng views</span></div>
            </div>
            <div class="pub-stat-item">
                <i class="fa-solid fa-crown" style="color: #F9A825;"></i>
                <div><span class="pub-stat-value" style="font-size: 0.85rem;">${topPost.title || '-'}</span><span class="pub-stat-label">${(topPost.views || 0).toLocaleString()} views</span></div>
            </div>
            <div class="pub-stat-item">
                <i class="fa-solid fa-chart-pie" style="color: #2E7D32;"></i>
                <div><span class="pub-stat-value">${performing} <span style="color: #2E7D32; font-size: 0.75rem;">🟢</span> / ${flop} <span style="color: #C62828; font-size: 0.75rem;">🔴</span></span><span class="pub-stat-label">Performing / Flop</span></div>
            </div>
        `;
    }

    function renderPublishedPosts() {
        if (!publishedTbody) return;
        publishedTbody.innerHTML = '';
        renderPubStatsBar();
        if (!contentBankData.published.length) { publishedTbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color: var(--text-muted);">Chưa có bài đăng nào.</td></tr>'; return; }

        contentBankData.published.forEach(pub => {
            const tr = document.createElement('tr');
            tr.className = 'pub-row-clickable';
            const statusLabel = { performing: '🟢 Performing', average: '🟡 Average', flop: '🔴 Flop' }[pub.status] || pub.status;
            const pi = { tiktok: '<i class="fa-brands fa-tiktok"></i>', youtube: '<i class="fa-brands fa-youtube" style="color:#FF0000;"></i>', facebook: '<i class="fa-brands fa-facebook" style="color:#1877F2;"></i>', instagram: '<i class="fa-brands fa-instagram" style="color:#E1306C;"></i>' }[pub.platform] || '';
            tr.innerHTML = `
                <td><span class="pub-status ${pub.status}">${statusLabel}</span></td>
                <td><strong>${pub.title}</strong></td>
                <td style="font-size: 1.1rem;">${pi}</td>
                <td>${pub.publishedDate || ''}</td>
                <td><strong>${(pub.views || 0).toLocaleString()}</strong></td>
                <td style="font-size: 0.85rem; color: var(--text-muted); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${pub.notes || '-'}</td>
                <td>
                    <button class="btn-edit-pub" data-id="${pub.id}" style="background:none; border:none; color: var(--primary-color); cursor: pointer; margin-right: 6px;" title="Chỉnh sửa"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-del-pub" data-id="${pub.id}" style="background:none; border:none; color: var(--text-muted); cursor: pointer;" title="Xóa"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tr.querySelector('.btn-edit-pub').addEventListener('click', () => {
                openEditPublished(pub);
            });
            tr.querySelector('.btn-del-pub').addEventListener('click', () => {
                if (confirm('Xóa?')) { contentBankData.published = contentBankData.published.filter(p => p.id !== pub.id); saveContentBank(contentBankData); renderPublishedPosts(); }
            });
            publishedTbody.appendChild(tr);
        });
    }

    function openEditPublished(pub) {
        editingPubId = pub.id;
        document.getElementById('pub-title').value = pub.title || '';
        document.getElementById('pub-platform').value = pub.platform || 'tiktok';
        document.getElementById('pub-date').value = pub.publishedDate || todayISO;
        document.getElementById('pub-views').value = pub.views || '';
        document.getElementById('pub-notes').value = pub.notes || '';
        document.getElementById('pub-status').value = pub.status || 'average';
        modalAddPublished.style.display = 'flex';
    }

    // Add Published Modal
    const modalAddPublished = document.getElementById('modal-add-published');
    document.getElementById('btn-add-published')?.addEventListener('click', () => {
        editingPubId = null;
        document.getElementById('pub-title').value = '';
        document.getElementById('pub-date').value = todayISO;
        document.getElementById('pub-views').value = '';
        document.getElementById('pub-notes').value = '';
        document.getElementById('pub-status').value = 'average';
        document.getElementById('pub-platform').value = 'tiktok';
        modalAddPublished.style.display = 'flex';
    });

    document.getElementById('btn-save-published')?.addEventListener('click', () => {
        const title = document.getElementById('pub-title').value.trim();
        if (!title) { alert('Nhập tiêu đề!'); return; }

        const data = {
            title,
            platform: document.getElementById('pub-platform').value,
            publishedDate: document.getElementById('pub-date').value,
            views: parseInt(document.getElementById('pub-views').value) || 0,
            notes: document.getElementById('pub-notes').value,
            status: document.getElementById('pub-status').value,
        };

        if (editingPubId) {
            // Edit mode: update existing
            const existing = contentBankData.published.find(p => p.id === editingPubId);
            if (existing) Object.assign(existing, data);
        } else {
            // Add mode: create new
            contentBankData.published.push({ id: 'pub-' + Date.now(), ...data, cardId: null });
        }

        editingPubId = null;
        saveContentBank(contentBankData); renderPublishedPosts();
        modalAddPublished.style.display = 'none';
    });

    document.getElementById('btn-close-published-modal')?.addEventListener('click', () => { editingPubId = null; modalAddPublished.style.display = 'none'; });
    document.getElementById('btn-cancel-published')?.addEventListener('click', () => { editingPubId = null; modalAddPublished.style.display = 'none'; });

    // ============================================================
    // 14. NICHE SETTINGS
    // ============================================================
    function renderNicheSettings() {
        const ws = getWs();

        // Niche Identity
        const nicheNameInput = document.getElementById('settings-niche-name');
        const nicheIconInput = document.getElementById('settings-niche-icon');
        if (nicheNameInput) nicheNameInput.value = ws.name || '';
        if (nicheIconInput) nicheIconInput.value = ws.icon || '';

        // Pillars
        const pillarsContainer = document.getElementById('settings-pillars');
        pillarsContainer.innerHTML = '';
        ws.pillars.forEach((p, i) => {
            const tag = document.createElement('span');
            tag.className = 'pillar-tag-item';
            tag.innerHTML = `${p} <button data-index="${i}"><i class="fa-solid fa-xmark"></i></button>`;
            tag.querySelector('button').addEventListener('click', () => {
                ws.pillars.splice(i, 1);
                saveWorkspaces(); renderNicheSettings(); updatePillarDropdowns(); updatePillarFilterOptions();
            });
            pillarsContainer.appendChild(tag);
        });

        // Brand
        document.getElementById('settings-tone').value = ws.brand.tone || '';
        document.getElementById('settings-hashtags').value = ws.brand.defaultHashtags || '';

        // Platform priority
        const ppList = document.getElementById('settings-platform-priority');
        ppList.innerHTML = '';
        ['tiktok', 'youtube', 'facebook', 'instagram'].forEach(p => {
            const btn = document.createElement('button');
            btn.className = 'platform-priority-item' + (ws.brand.platformPriority.includes(p) ? ' active' : '');
            btn.textContent = platformNames[p];
            btn.addEventListener('click', () => {
                if (ws.brand.platformPriority.includes(p)) ws.brand.platformPriority = ws.brand.platformPriority.filter(x => x !== p);
                else ws.brand.platformPriority.push(p);
                saveWorkspaces(); renderNicheSettings();
            });
            ppList.appendChild(btn);
        });

        // Checklists
        renderSettingsChecklist('short', ws.checklistShort, 'settings-checklist-short');
        renderSettingsChecklist('long', ws.checklistLong, 'settings-checklist-long');
    }

    function renderSettingsChecklist(type, items, containerId) {
        const ul = document.getElementById(containerId);
        ul.innerHTML = '';
        items.forEach((step, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="step-num">${i + 1}.</span> <span class="step-name">${step}</span> <button data-type="${type}" data-index="${i}"><i class="fa-solid fa-trash"></i></button>`;
            li.querySelector('button').addEventListener('click', () => {
                const ws = getWs();
                if (type === 'short') ws.checklistShort.splice(i, 1);
                else ws.checklistLong.splice(i, 1);
                saveWorkspaces(); renderNicheSettings();
            });
            ul.appendChild(li);
        });
    }

    // Add pillar
    document.getElementById('btn-add-pillar')?.addEventListener('click', () => {
        const input = document.getElementById('new-pillar-input');
        if (input.value.trim()) {
            getWs().pillars.push(input.value.trim());
            input.value = '';
            saveWorkspaces(); renderNicheSettings(); updatePillarDropdowns(); updatePillarFilterOptions();
        }
    });

    // Add checklist steps
    document.querySelectorAll('.btn-add-checklist-step').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.target;
            const input = document.getElementById(`new-checklist-${type}-input`);
            if (input.value.trim()) {
                const ws = getWs();
                if (type === 'short') ws.checklistShort.push(input.value.trim());
                else ws.checklistLong.push(input.value.trim());
                input.value = '';
                saveWorkspaces(); renderNicheSettings();
            }
        });
    });

    // Save all settings
    document.getElementById('btn-save-settings')?.addEventListener('click', () => {
        const ws = getWs();

        // Save niche name & icon
        const newName = document.getElementById('settings-niche-name').value.trim();
        const newIcon = document.getElementById('settings-niche-icon').value.trim();
        if (newName) ws.name = newName;
        if (newIcon) ws.icon = newIcon;

        ws.brand.tone = document.getElementById('settings-tone').value;
        ws.brand.defaultHashtags = document.getElementById('settings-hashtags').value;
        saveWorkspaces();
        renderWorkspaceSwitcher();
        alert('✅ Settings saved!');
    });

    // ============================================================
    // 15. WORKFLOW PIPELINE, STATS, FILTER, BATCH, CONFETTI
    // ============================================================
    function updatePipeline() {
        const colMap = { 'col-idea': 'idea', 'col-script': 'script', 'col-storyboard': 'storyboard', 'col-production': 'production', 'col-ready': 'ready', 'col-published': 'published' };
        const total = cardsData.length || 1;
        Object.entries(colMap).forEach(([colId, name]) => {
            const count = cardsData.filter(c => c.status === colId).length;
            const countEl = document.getElementById(`pipe-count-${name}`);
            const barEl = document.getElementById(`pipe-bar-${name}`);
            const stepEl = document.querySelector(`.pipeline-step[data-col="${colId}"]`);
            if (countEl) countEl.textContent = count;
            if (barEl) barEl.style.width = `${(count / total) * 100}%`;
            if (stepEl) stepEl.classList.toggle('has-items', count > 0);
        });
    }

    document.querySelectorAll('.pipeline-step').forEach(step => {
        step.addEventListener('click', () => {
            const col = document.getElementById(step.getAttribute('data-col'));
            if (col) { col.scrollIntoView({ behavior: 'smooth', inline: 'center' }); col.style.boxShadow = '0 0 0 3px var(--primary-color)'; setTimeout(() => col.style.boxShadow = '', 1500); }
            document.querySelectorAll('.pipeline-step').forEach(s => s.classList.remove('active'));
            step.classList.add('active');
        });
    });

    function updateWorkflowStats() {
        const total = cardsData.length;
        let overdue = 0, ontime = 0, thisWeekDone = 0;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(today); startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
        const endOfWeek = new Date(startOfWeek); endOfWeek.setDate(endOfWeek.getDate() + 6);

        cardsData.forEach(card => {
            const dl = getDeadlineStatus(card);
            if (dl === 'overdue') overdue++;
            else ontime++;
            if ((card.status === 'col-ready' || card.status === 'col-published') && card.date) {
                const d = new Date(card.date + 'T00:00:00');
                if (d >= startOfWeek && d <= endOfWeek) thisWeekDone++;
            }
        });

        const e = (id) => document.getElementById(id);
        if (e('wf-total')) e('wf-total').textContent = total;
        if (e('wf-ontime')) e('wf-ontime').textContent = ontime;
        if (e('wf-overdue')) e('wf-overdue').textContent = overdue;
        if (e('wf-thisweek')) e('wf-thisweek').textContent = thisWeekDone;
    }

    // Batch
    function updateBatchBar() {
        const bar = document.getElementById('batch-action-bar');
        const countEl = document.getElementById('batch-count');
        if (selectedCardIds.size > 0) { bar.classList.add('visible'); countEl.textContent = `${selectedCardIds.size} đã chọn`; }
        else bar.classList.remove('visible');
    }

    document.getElementById('btn-batch-move')?.addEventListener('click', () => {
        const target = document.getElementById('batch-move-target').value;
        if (!target) { alert('Chọn cột đích!'); return; }
        let movedToReady = false;
        selectedCardIds.forEach(id => {
            const card = cardsData.find(c => c.id === id);
            if (card) {
                if (card.status !== 'col-ready' && target === 'col-ready') movedToReady = true;
                if (target === 'col-published' && card.status !== 'col-published') autoAddToPublished(card);
                card.status = target;
            }
        });
        selectedCardIds.clear(); saveData(); renderBoard(); updateBatchBar();
        if (movedToReady) launchConfetti();
    });

    document.getElementById('btn-batch-delete')?.addEventListener('click', () => {
        if (confirm(`Xóa ${selectedCardIds.size} kịch bản?`)) {
            cardsData = cardsData.filter(c => !selectedCardIds.has(c.id));
            selectedCardIds.clear(); saveData(); renderBoard(); updateBatchBar();
        }
    });

    document.getElementById('btn-batch-cancel')?.addEventListener('click', () => { selectedCardIds.clear(); updateBatchBar(); renderBoard(); });

    // Filters
    document.querySelectorAll('.wf-filter-btn[data-filter-plat]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.wf-filter-btn[data-filter-plat]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            wfFilterPlatform = btn.getAttribute('data-filter-plat');
            renderBoard();
        });
    });

    document.getElementById('wf-filter-deadline')?.addEventListener('change', (e) => { wfFilterDeadline = e.target.value; renderBoard(); });
    document.getElementById('wf-filter-pillar')?.addEventListener('change', (e) => { wfFilterPillar = e.target.value; renderBoard(); });
    document.getElementById('wf-filter-format')?.addEventListener('change', (e) => { wfFilterFormat = e.target.value; renderBoard(); });
    document.getElementById('wf-sort')?.addEventListener('change', (e) => { wfSortBy = e.target.value; renderBoard(); });

    let searchTimeout = null;
    document.getElementById('wf-search')?.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => { wfSearchQuery = e.target.value; renderBoard(); }, 250);
    });

    // Confetti
    function launchConfetti() {
        const canvas = document.getElementById('confetti-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth; canvas.height = window.innerHeight;
        const particles = [];
        const colors = ['#7F5AF0', '#2CB67D', '#FFCA28', '#FF4D4D', '#4D8BF5', '#A78BFA', '#E1306C', '#FFAB40'];
        for (let i = 0; i < 120; i++) {
            particles.push({ x: canvas.width / 2 + (Math.random() - 0.5) * 200, y: canvas.height / 2, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 1) * 18 - 4, size: Math.random() * 8 + 3, color: colors[Math.floor(Math.random() * colors.length)], rotation: Math.random() * 360, rotationSpeed: (Math.random() - 0.5) * 10, life: 1 });
        }
        let frame = 0;
        function animate() {
            if (frame >= 120) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.rotation += p.rotationSpeed; p.life -= 0.008;
                if (p.life > 0) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.rotation * Math.PI) / 180); ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore(); }
            });
            frame++;
            requestAnimationFrame(animate);
        }
        animate();
    }

    // ============================================================
    // 15.5 DASHBOARD FOLDERS (Project + Agent)
    // ============================================================
    let agentFolders = JSON.parse(localStorage.getItem('ch_agent_folders')) || [];

    function saveAgentFolders() {
        localStorage.setItem('ch_agent_folders', JSON.stringify(agentFolders));
    }

    function renderDashFolders() {
        renderProjectFolders();
        renderAgentFolders();
    }

    function renderProjectFolders() {
        const container = document.getElementById('dash-project-folders');
        if (!container) return;
        container.innerHTML = '';

        workspaces.forEach(ws => {
            const cardsKey = `ch_cards_${ws.id}`;
            const wsCards = JSON.parse(localStorage.getItem(cardsKey)) || [];
            const card = document.createElement('div');
            card.className = 'dash-folder-card' + (ws.id === activeWsId ? ' active' : '');
            card.innerHTML = `
                <div class="dash-folder-icon">${ws.icon}</div>
                <div class="dash-folder-name">${ws.name}</div>
                <div class="dash-folder-count">${wsCards.length} kịch bản</div>
            `;
            card.addEventListener('click', () => {
                switchWorkspace(ws.id);
            });
            container.appendChild(card);
        });

        // Add "+" card
        const addCard = document.createElement('div');
        addCard.className = 'dash-folder-card add-new';
        addCard.innerHTML = `
            <div class="dash-folder-icon"><i class="fa-solid fa-plus"></i></div>
            <div class="dash-folder-name" style="color: var(--primary-color);">Tạo dự án</div>
        `;
        addCard.addEventListener('click', () => openAddWorkspaceModal());
        container.appendChild(addCard);
    }

    function renderAgentFolders() {
        const container = document.getElementById('dash-agent-folders');
        if (!container) return;
        container.innerHTML = '';

        if (agentFolders.length === 0) {
            container.innerHTML = '<div class="dash-empty" style="padding: 1.5rem;"><i class="fa-solid fa-folder-plus" style="font-size: 1.5rem; color: var(--text-muted);"></i><p style="font-size: 0.85rem;">Chưa có folder agent nào</p></div>';
            return;
        }

        agentFolders.forEach((folder, idx) => {
            const card = document.createElement('div');
            card.className = 'agent-folder-card';
            card.innerHTML = `
                <div class="agent-folder-icon"><i class="fa-solid fa-robot"></i></div>
                <div class="agent-folder-info">
                    <div class="agent-folder-name">${folder.name}</div>
                    <div class="agent-folder-path">${folder.path}</div>
                </div>
                <div class="agent-folder-actions">
                    <button class="btn-del-agent" data-idx="${idx}" title="Xoá"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            card.querySelector('.btn-del-agent').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`Xoá folder "${folder.name}"?`)) {
                    agentFolders.splice(idx, 1);
                    saveAgentFolders();
                    renderAgentFolders();
                }
            });
            container.appendChild(card);
        });
    }

    // Add Agent Folder button
    document.getElementById('btn-add-agent-folder')?.addEventListener('click', () => {
        const name = prompt('Tên folder agent:', 'My AI Agent');
        if (!name) return;
        const path = prompt('Đường dẫn folder:', 'C:\\Agents\\MyAgent');
        if (!path) return;
        agentFolders.push({ name: name.trim(), path: path.trim() });
        saveAgentFolders();
        renderAgentFolders();
    });

    // ============================================================
    // 16. ADD WORKSPACE (CREATE NEW PROJECT)
    // ============================================================
    const modalAddWorkspace = document.getElementById('modal-add-workspace');
    const newWsIcon = document.getElementById('new-ws-icon');
    const newWsName = document.getElementById('new-ws-name');
    const newWsTone = document.getElementById('new-ws-tone');
    const newWsHashtags = document.getElementById('new-ws-hashtags');
    const newWsPillarInput = document.getElementById('new-ws-pillar-input');
    const newWsPillarsTags = document.getElementById('new-ws-pillars-tags');
    let newWsPillars = [];

    function openAddWorkspaceModal() {
        // Reset form
        if (newWsIcon) newWsIcon.value = '🎯';
        if (newWsName) newWsName.value = '';
        if (newWsTone) newWsTone.value = '';
        if (newWsHashtags) newWsHashtags.value = '';
        if (newWsPillarInput) newWsPillarInput.value = '';
        newWsPillars = [];
        renderNewWsPillars();

        // Reset platform checkboxes
        document.querySelectorAll('#new-ws-platforms input[type="checkbox"]').forEach(chk => {
            chk.checked = (chk.value === 'tiktok');
        });

        // Reset emoji picker selection
        document.querySelectorAll('#emoji-quick-picker button').forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.emoji === '🎯');
        });

        if (modalAddWorkspace) modalAddWorkspace.style.display = 'flex';
    }

    function closeAddWorkspaceModal() {
        if (modalAddWorkspace) modalAddWorkspace.style.display = 'none';
    }

    // Emoji Quick Picker
    document.querySelectorAll('#emoji-quick-picker button').forEach(btn => {
        btn.addEventListener('click', () => {
            if (newWsIcon) newWsIcon.value = btn.dataset.emoji;
            document.querySelectorAll('#emoji-quick-picker button').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });

    // Pillar tags management
    function renderNewWsPillars() {
        if (!newWsPillarsTags) return;
        newWsPillarsTags.innerHTML = '';
        newWsPillars.forEach((p, i) => {
            const tag = document.createElement('span');
            tag.className = 'new-ws-pillar-tag';
            tag.innerHTML = `${p} <button type="button" data-index="${i}"><i class="fa-solid fa-xmark"></i></button>`;
            tag.querySelector('button').addEventListener('click', () => {
                newWsPillars.splice(i, 1);
                renderNewWsPillars();
            });
            newWsPillarsTags.appendChild(tag);
        });
    }

    document.getElementById('btn-new-ws-add-pillar')?.addEventListener('click', () => {
        const val = newWsPillarInput.value.trim();
        if (val && !newWsPillars.includes(val)) {
            newWsPillars.push(val);
            newWsPillarInput.value = '';
            renderNewWsPillars();
        }
    });

    // Allow Enter key to add pillar
    newWsPillarInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('btn-new-ws-add-pillar')?.click();
        }
    });

    // Generate slug ID from name
    function generateWsId(name) {
        return name.toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove diacritics
            .replace(/đ/g, 'd').replace(/Đ/g, 'd')
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .substring(0, 30)
            + '-' + Date.now().toString(36);
    }

    // Save new workspace
    document.getElementById('btn-save-workspace')?.addEventListener('click', () => {
        const name = newWsName.value.trim();
        if (!name) {
            alert('Vui lòng nhập tên dự án!');
            newWsName.focus();
            return;
        }

        const icon = newWsIcon.value.trim() || '🎯';
        const tone = newWsTone.value.trim() || '';
        const hashtags = newWsHashtags.value.trim() || '';
        const platforms = Array.from(document.querySelectorAll('#new-ws-platforms input:checked')).map(c => c.value);
        if (platforms.length === 0) platforms.push('tiktok');

        const newWorkspace = {
            id: generateWsId(name),
            name,
            icon,
            pillars: [...newWsPillars],
            checklistShort: ['Scripting', 'Gather B-roll', 'Record VO', 'Edit & Grade', 'Caption + Thumb'],
            checklistLong: ['Research & Outline', 'Script Draft', 'Record A-roll', 'Record B-roll', 'Voiceover', 'Edit & Grade', 'Thumbnail Design', 'SEO Tags', 'Caption + Schedule'],
            brand: {
                tone,
                defaultHashtags: hashtags,
                platformPriority: platforms
            }
        };

        workspaces.push(newWorkspace);
        saveWorkspaces();

        // Switch to the new workspace
        switchWorkspace(newWorkspace.id);
        closeAddWorkspaceModal();

        alert(`✅ Dự án "${name}" đã được tạo thành công!`);
    });

    // Close/Cancel modal
    document.getElementById('btn-close-workspace-modal')?.addEventListener('click', closeAddWorkspaceModal);
    document.getElementById('btn-cancel-workspace')?.addEventListener('click', closeAddWorkspaceModal);

    // ============================================================
    // 17. DELETE WORKSPACE
    // ============================================================
    const modalDeleteWorkspace = document.getElementById('modal-delete-workspace');
    const deleteWsMessage = document.getElementById('delete-ws-message');

    document.getElementById('btn-delete-workspace')?.addEventListener('click', () => {
        if (workspaces.length <= 1) {
            alert('Không thể xoá dự án cuối cùng! Bạn cần ít nhất 1 dự án.');
            return;
        }
        const ws = getWs();
        if (deleteWsMessage) {
            deleteWsMessage.innerHTML = `Bạn đang xoá dự án <strong>"${ws.icon} ${ws.name}"</strong>.<br>Toàn bộ dữ liệu (kịch bản, calendar, content bank...) sẽ bị xoá vĩnh viễn. Hành động này không thể hoàn tác.`;
        }
        if (modalDeleteWorkspace) modalDeleteWorkspace.style.display = 'flex';
    });

    document.getElementById('btn-confirm-delete-ws')?.addEventListener('click', () => {
        const wsId = activeWsId;
        
        // Remove workspace data from localStorage
        localStorage.removeItem(`ch_cards_${wsId}`);
        localStorage.removeItem(`ch_comp_${wsId}`);
        localStorage.removeItem(`ch_dream_${wsId}`);
        localStorage.removeItem(`ch_bank_${wsId}`);

        // Remove workspace from array
        workspaces = workspaces.filter(w => w.id !== wsId);
        saveWorkspaces();

        // Switch to first remaining workspace
        if (modalDeleteWorkspace) modalDeleteWorkspace.style.display = 'none';
        switchWorkspace(workspaces[0].id);

        alert('🗑️ Dự án đã được xoá!');
    });

    document.getElementById('btn-cancel-delete-ws')?.addEventListener('click', () => {
        if (modalDeleteWorkspace) modalDeleteWorkspace.style.display = 'none';
    });

    // ============================================================
    // 18. INITIALIZATION
    // ============================================================
    renderWorkspaceSwitcher();
    renderAll();
});
