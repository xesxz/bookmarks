// 书签管理器 - 全页面版本
class BookmarkManager {
  constructor() {
    this.bookmarkTree = [];
    this.allBookmarks = [];
    this.currentView = 'tree';
    this.selectedFolder = '0';
    this.selectedItems = new Set();
    this.expandedFolders = new Set(['0']);
    this.searchQuery = '';
    this.currentEditingId = null;
    this.currentDeletingId = null;
    this.moveTargetId = null;

    this.init();
  }

  async init() {
    this.bindEvents();
    await this.loadBookmarks();
  }

  async loadBookmarks() {
    const tree = await chrome.bookmarks.getTree();
    this.bookmarkTree = tree[0].children || [];
    this.flattenBookmarks();
    this.updateStats();
    this.render();
  }

  flattenBookmarks() {
    const bookmarks = [];
    const folders = [];

    const traverse = (node, path = []) => {
      const currentPath = [...path, { id: node.id, title: node.title }];

      if (node.url) {
        bookmarks.push({
          ...node,
          path: currentPath,
          folderId: path[path.length - 1]?.id || '0'
        });
      } else {
        folders.push({
          ...node,
          path: currentPath,
          folderId: path[path.length - 1]?.id || '0'
        });

        if (node.children) {
          node.children.forEach(child => traverse(child, currentPath));
        }
      }
    };

    this.bookmarkTree.forEach(node => traverse(node, [{ id: '0', title: '书签栏' }]));

    this.allBookmarks = { bookmarks, folders };
  }

  updateStats() {
    const totalBookmarks = this.allBookmarks.bookmarks.length;
    const totalFolders = this.allBookmarks.folders.length;

    document.getElementById('totalBookmarks').textContent = totalBookmarks;
    document.getElementById('totalFolders').textContent = totalFolders;
  }

  render() {
    this.renderTreeNav();
    this.renderMainContent();
  }

  renderTreeNav() {
    const container = document.getElementById('treeNav');
    if (!container) return;

    const buildTree = (nodes, level = 0) => {
      if (!nodes || nodes.length === 0) return '';

      return `
        <div class="tree-children ${level === 0 || this.expandedFolders.has(nodes[0]?.parentId || '0') ? 'expanded' : ''}">
          ${nodes.map(node => {
            const isFolder = !node.url;
            const isExpanded = this.expandedFolders.has(node.id);
            const isActive = this.selectedFolder === node.id;
            const hasChildren = isFolder && node.children && node.children.length > 0;
            const childCount = isFolder ? (node.children?.length || 0) : 0;

            if (!isFolder) return '';

            return `
              <div class="tree-item-wrapper">
                <div class="tree-item ${isActive ? 'active' : ''}"
                     data-id="${node.id}"
                     style="padding-left: ${12 + level * 16}px">
                  <span class="toggle-icon ${isExpanded ? 'expanded' : ''} ${hasChildren ? '' : 'hidden'}"
                        data-id="${node.id}">▶</span>
                  <span class="folder-icon">${isExpanded ? '📂' : '📁'}</span>
                  <span class="folder-label">${node.title || '(无标题)'}</span>
                  ${childCount > 0 ? `<span class="count">${childCount}</span>` : ''}
                </div>
                ${hasChildren ? buildTree(node.children, level + 1) : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    container.innerHTML = `
      <div class="tree-root">
        <div class="tree-item ${this.selectedFolder === '0' ? 'active' : ''}" data-id="0">
          <span class="folder-icon">📚</span>
          <span class="folder-label">全部书签</span>
        </div>
        ${buildTree(this.bookmarkTree)}
      </div>
    `;

    container.querySelectorAll('.tree-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        this.selectFolder(id);
      });
    });

    container.querySelectorAll('.toggle-icon:not(.hidden)').forEach(toggle => {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = e.target.dataset.id;
        this.toggleFolder(id);
      });
    });
  }

  selectFolder(id) {
    this.selectedFolder = id;
    this.selectedItems.clear();
    this.updateQuickActions();
    this.render();
  }

  toggleFolder(id) {
    if (this.expandedFolders.has(id)) {
      this.expandedFolders.delete(id);
    } else {
      this.expandedFolders.add(id);
    }
    this.renderTreeNav();
  }

  renderMainContent() {
    const container = document.getElementById('bookmarksGrid');
    if (!container) return;

    this.updateBreadcrumb();

    let bookmarksToShow = [];

    if (this.searchQuery) {
      bookmarksToShow = this.searchBookmarks(this.searchQuery);
      this.renderSearchResults(container, bookmarksToShow);
      return;
    }

    if (this.currentView === 'flat') {
      if (this.selectedFolder === '0') {
        bookmarksToShow = [...this.allBookmarks.bookmarks];
        this.renderFlatView(container, bookmarksToShow, '所有书签');
      } else {
        bookmarksToShow = this.getAllBookmarksInFolder(this.selectedFolder);
        const folder = this.findFolder(this.selectedFolder);
        this.renderFlatView(container, bookmarksToShow, folder?.title || '未命名文件夹');
      }
    } else {
      this.renderTreeView(container);
    }

    if (bookmarksToShow.length === 0 && this.currentView === 'flat') {
      this.renderEmptyState(container);
    }
  }

  updateBreadcrumb() {
    const container = document.getElementById('mainBreadcrumb');
    if (!container) return;

    if (this.searchQuery) {
      container.innerHTML = `
        <span class="crumb-item" data-id="0">全部书签</span>
        <span class="crumb-separator">/</span>
        <span class="crumb-item active">搜索结果: "${this.searchQuery}"</span>
      `;
    } else if (this.selectedFolder === '0') {
      container.innerHTML = `<span class="crumb-item active">全部书签</span>`;
    } else {
      const path = this.getFolderPath(this.selectedFolder);

      container.innerHTML = path.map((f, index) => {
        const isLast = index === path.length - 1;
        return `
          ${index > 0 ? '<span class="crumb-separator">/</span>' : ''}
          <span class="crumb-item ${isLast ? 'active' : ''}" data-id="${f.id}">
            ${f.title}
          </span>
        `;
      }).join('');
    }

    container.querySelectorAll('.crumb-item:not(.active)').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        this.selectFolder(id);
      });
    });
  }

  getFolderPath(folderId) {
    const folder = this.findFolder(folderId);
    if (!folder) return [{ id: '0', title: '全部书签' }];

    const path = [folder];
    let current = folder;

    while (current.parentId && current.parentId !== '0') {
      const parent = this.findFolder(current.parentId);
      if (parent) {
        path.unshift(parent);
        current = parent;
      } else {
        break;
      }
    }

    path.unshift({ id: '0', title: '全部书签' });
    return path;
  }

  searchBookmarks(query) {
    const lowerQuery = query.toLowerCase();
    return this.allBookmarks.bookmarks.filter(b =>
      b.title.toLowerCase().includes(lowerQuery) ||
      b.url.toLowerCase().includes(lowerQuery)
    );
  }

  renderSearchResults(container, results) {
    if (results.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">🔍</div>
          <h3>未找到匹配的书签</h3>
          <p>尝试使用其他关键词搜索</p>
        </div>
      `;
      return;
    }

    const groupedByFolder = results.reduce((acc, bookmark) => {
      const folderId = bookmark.folderId || '0';
      const folder = this.findFolder(folderId) || { id: '0', title: '其他' };
      if (!acc[folder.id]) {
        acc[folder.id] = { folder, bookmarks: [] };
      }
      acc[folder.id].bookmarks.push(bookmark);
      return acc;
    }, {});

    container.innerHTML = Object.values(groupedByFolder).map(group => `
      <div class="grid-section">
        <div class="grid-section-title">
          📁 ${group.folder.title}
          <span class="count">${group.bookmarks.length} 个书签</span>
        </div>
        <div class="grid-content">
          ${group.bookmarks.map(b => this.createBookmarkCardHTML(b)).join('')}
        </div>
      </div>
    `).join('');

    this.attachCardEvents(container);
  }

  getAllBookmarksInFolder(folderId) {
    const folder = this.findFolder(folderId);
    if (!folder) return [];

    const bookmarks = [];

    const collect = (node) => {
      if (node.url) {
        bookmarks.push(node);
      }
      if (node.children) {
        node.children.forEach(collect);
      }
    };

    collect(folder);
    return bookmarks;
  }

  findFolder(folderId) {
    const search = (nodes) => {
      for (const node of nodes) {
        if (node.id === folderId) return node;
        if (node.children) {
          const found = search(node.children);
          if (found) return found;
        }
      }
      return null;
    };

    return search(this.bookmarkTree);
  }

  renderFlatView(container, bookmarks, title) {
    container.innerHTML = `
      <div class="grid-section">
        <div class="grid-section-title">
          📄 ${title}
          <span class="count">${bookmarks.length} 个书签</span>
        </div>
        <div class="grid-content">
          ${bookmarks.map(b => this.createBookmarkCardHTML(b)).join('')}
        </div>
      </div>
    `;

    this.attachCardEvents(container);
  }

  renderTreeView(container) {
    const renderFolder = (folderId, level = 0) => {
      const folder = this.findFolder(folderId);
      if (!folder) return '';

      const bookmarks = folder.children?.filter(c => c.url) || [];
      const subFolders = folder.children?.filter(c => !c.url) || [];

      let html = '';

      subFolders.forEach(subFolder => {
        html += renderFolder(subFolder.id, level + 1);
      });

      if (bookmarks.length > 0) {
        html += `
          <div class="grid-section" style="margin-left: ${level * 20}px">
            <div class="grid-section-title">
              📁 ${folder.title}
              <span class="count">${bookmarks.length} 个书签</span>
            </div>
            <div class="grid-content">
              ${bookmarks.map(b => this.createBookmarkCardHTML(b)).join('')}
            </div>
          </div>
        `;
      }

      return html;
    };

    if (this.selectedFolder === '0') {
      let html = '';
      this.bookmarkTree.forEach(root => {
        html += renderFolder(root.id);
      });
      container.innerHTML = html || this.getEmptyStateHTML();
    } else {
      const folder = this.findFolder(this.selectedFolder);
      if (folder) {
        container.innerHTML = renderFolder(this.selectedFolder);
        if (!container.innerHTML) {
          container.innerHTML = this.getEmptyStateHTML();
        }
      }
    }

    this.attachCardEvents(container);
  }

  createBookmarkCardHTML(bookmark) {
    const isSelected = this.selectedItems.has(bookmark.id);
    const domain = bookmark.url ? new URL(bookmark.url).hostname : '';

    return `
      <div class="bookmark-card ${isSelected ? 'selected' : ''}" data-id="${bookmark.id}">
        <div class="checkbox"></div>
        <div class="icon">
          <img src="https://www.google.com/s2/favicons?domain=${domain}&size=32" alt=""
               onerror="this.parentElement.innerHTML='📄'">
        </div>
        <div class="info">
          <div class="title" title="${bookmark.title}">${bookmark.title || '(无标题)'}</div>
          <div class="url" title="${bookmark.url}">${domain}</div>
        </div>
        <div class="actions">
          <button class="btn-icon" title="编辑" data-action="edit">✏️</button>
          <button class="btn-icon" title="删除" data-action="delete">🗑️</button>
        </div>
      </div>
    `;
  }

  getEmptyStateHTML() {
    return `
      <div class="empty-state">
        <div class="icon">📭</div>
        <h3>暂无书签</h3>
        <p>点击"添加当前页面"按钮添加书签，或创建新文件夹</p>
      </div>
    `;
  }

  bindEvents() {
    const globalSearch = document.getElementById('globalSearch');
    const clearGlobalSearch = document.getElementById('clearGlobalSearch');

    if (globalSearch) {
      globalSearch.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        if (clearGlobalSearch) {
          clearGlobalSearch.style.display = this.searchQuery ? 'block' : 'none';
        }
        this.renderMainContent();
      });
    }

    if (clearGlobalSearch) {
      clearGlobalSearch.addEventListener('click', () => {
        this.searchQuery = '';
        if (globalSearch) globalSearch.value = '';
        clearGlobalSearch.style.display = 'none';
        this.renderMainContent();
      });
    }

    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentView = btn.dataset.view;
        this.renderMainContent();
      });
    });

    const addCurrentPage = document.getElementById('addCurrentPage');
    const addNewFolder = document.getElementById('addNewFolder');
    const expandAll = document.getElementById('expandAll');
    const collapseAll = document.getElementById('collapseAll');

    if (addCurrentPage) {
      addCurrentPage.addEventListener('click', () => this.addCurrentPage());
    }

    if (addNewFolder) {
      addNewFolder.addEventListener('click', () => this.addNewFolder());
    }

    if (expandAll) {
      expandAll.addEventListener('click', () => {
        const allFolders = this.allBookmarks.folders.map(f => f.id);
        this.expandedFolders = new Set(['0', ...allFolders]);
        this.render();
      });
    }

    if (collapseAll) {
      collapseAll.addEventListener('click', () => {
        this.expandedFolders = new Set(['0']);
        this.render();
      });
    }

    document.querySelectorAll('.modal-close, #closeModal, #closeConfirmModal, #closeMoveModal').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    const cancelEdit = document.getElementById('cancelEdit');
    const saveEdit = document.getElementById('saveEdit');

    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => this.closeAllModals());
    }

    if (saveEdit) {
      saveEdit.addEventListener('click', () => this.saveEdit());
    }

    const cancelDelete = document.getElementById('cancelDelete');
    const confirmDelete = document.getElementById('confirmDelete');

    if (cancelDelete) {
      cancelDelete.addEventListener('click', () => this.closeAllModals());
    }

    if (confirmDelete) {
      confirmDelete.addEventListener('click', () => this.confirmDelete());
    }

    const cancelMove = document.getElementById('cancelMove');
    const confirmMove = document.getElementById('confirmMove');

    if (cancelMove) {
      cancelMove.addEventListener('click', () => this.closeAllModals());
    }

    if (confirmMove) {
      confirmMove.addEventListener('click', () => this.confirmMove());
    }

    const clearSelection = document.getElementById('clearSelection');
    const batchDelete = document.getElementById('batchDelete');
    const batchMove = document.getElementById('batchMove');

    if (clearSelection) {
      clearSelection.addEventListener('click', () => {
        this.selectedItems.clear();
        this.updateQuickActions();
        this.render();
      });
    }

    if (batchDelete) {
      batchDelete.addEventListener('click', () => this.batchDelete());
    }

    if (batchMove) {
      batchMove.addEventListener('click', () => this.openMoveModal());
    }

    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeAllModals();
        }
      });
    });
  }

  attachCardEvents(container) {
    container.querySelectorAll('.bookmark-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.actions') || e.target.closest('.btn-icon')) {
          return;
        }

        const id = card.dataset.id;
        const bookmark = this.allBookmarks.bookmarks.find(b => b.id === id);

        if (!bookmark) return;

        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (this.selectedItems.has(id)) {
            this.selectedItems.delete(id);
          } else {
            this.selectedItems.add(id);
          }
          this.updateQuickActions();
          card.classList.toggle('selected', this.selectedItems.has(id));
          return;
        }

        if (bookmark.url) {
          window.open(bookmark.url, '_blank');
        } else {
          this.selectFolder(bookmark.id);
        }
      });

      const checkbox = card.querySelector('.checkbox');
      if (checkbox) {
        checkbox.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = card.dataset.id;
          if (this.selectedItems.has(id)) {
            this.selectedItems.delete(id);
          } else {
            this.selectedItems.add(id);
          }
          this.updateQuickActions();
          card.classList.toggle('selected', this.selectedItems.has(id));
        });
      }
    });

    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-icon');
      if (!btn) return;

      e.stopPropagation();

      const card = btn.closest('.bookmark-card');
      const id = card?.dataset.id;
      const action = btn.dataset.action;

      console.log('操作按钮点击:', { id, action });

      if (!id || !action) {
        console.error('缺少 id 或 action');
        return;
      }

      const bookmark = this.findBookmark(id);
      if (!bookmark) {
        console.error('未找到书签:', id);
        return;
      }

      console.log('执行操作:', action, bookmark);

      switch (action) {
        case 'edit':
          this.openEditModal(bookmark);
          break;
        case 'delete':
          this.openDeleteModal(bookmark);
          break;
      }
    });
  }

  findBookmark(id) {
    const search = (nodes) => {
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = search(node.children);
          if (found) return found;
        }
      }
      return null;
    };

    return search(this.bookmarkTree);
  }

  renderEmptyState(container) {
    container.innerHTML = this.getEmptyStateHTML();
  }

  updateQuickActions() {
    const quickActions = document.getElementById('quickActions');
    const selectedCount = document.getElementById('selectedCount');

    if (!quickActions || !selectedCount) return;

    const count = this.selectedItems.size;
    selectedCount.textContent = count;

    if (count > 0) {
      quickActions.style.display = 'flex';
    } else {
      quickActions.style.display = 'none';
    }
  }

  async addCurrentPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) {
        alert('无法获取当前页面信息');
        return;
      }

      await chrome.bookmarks.create({
        parentId: this.selectedFolder === '0' ? '1' : this.selectedFolder,
        title: tab.title,
        url: tab.url
      });

      await this.loadBookmarks();
    } catch (error) {
      console.error('添加书签失败:', error);
      alert('添加书签失败');
    }
  }

  async addNewFolder() {
    const title = prompt('请输入文件夹名称:', '新文件夹');
    if (!title || !title.trim()) return;

    try {
      await chrome.bookmarks.create({
        parentId: this.selectedFolder === '0' ? '1' : this.selectedFolder,
        title: title.trim()
      });

      await this.loadBookmarks();
    } catch (error) {
      console.error('创建文件夹失败:', error);
      alert('创建文件夹失败');
    }
  }

  openEditModal(bookmark) {
    console.log('打开编辑模态框:', bookmark);
    this.currentEditingId = bookmark.id;
    const isFolder = !bookmark.url;

    const modalTitle = document.getElementById('modalTitle');
    const editTitle = document.getElementById('editTitle');
    const urlGroup = document.getElementById('urlGroup');
    const editUrl = document.getElementById('editUrl');
    const editModal = document.getElementById('editModal');

    if (modalTitle) modalTitle.textContent = isFolder ? '编辑文件夹' : '编辑书签';
    if (editTitle) editTitle.value = bookmark.title || '';
    if (urlGroup) urlGroup.style.display = isFolder ? 'none' : 'block';

    if (!isFolder && editUrl) {
      editUrl.value = bookmark.url || '';
    }

    if (editModal) {
      editModal.classList.add('show');
      console.log('编辑模态框已显示');
    } else {
      console.error('找不到 editModal 元素');
    }
  }

  async saveEdit() {
    const titleInput = document.getElementById('editTitle');
    const urlInput = document.getElementById('editUrl');

    const title = titleInput?.value.trim();
    const url = urlInput?.value.trim();

    if (!title) {
      alert('请输入标题');
      return;
    }

    try {
      const updates = { title };
      if (url) updates.url = url;

      await chrome.bookmarks.update(this.currentEditingId, updates);
      this.closeAllModals();
      await this.loadBookmarks();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败');
    }
  }

  openDeleteModal(bookmark) {
    console.log('打开删除模态框:', bookmark);
    this.currentDeletingId = bookmark.id;
    const isFolder = !bookmark.url;
    const name = bookmark.title || '(无标题)';

    const confirmMessage = document.getElementById('confirmMessage');
    const confirmModal = document.getElementById('confirmModal');

    if (confirmMessage) {
      confirmMessage.textContent = `确定要删除"${name}"${isFolder ? '及其所有内容' : ''}吗？`;
    }

    if (confirmModal) {
      confirmModal.classList.add('show');
      console.log('删除模态框已显示');
    } else {
      console.error('找不到 confirmModal 元素');
    }
  }

  async confirmDelete() {
    try {
      await chrome.bookmarks.removeTree(this.currentDeletingId);
      this.selectedItems.delete(this.currentDeletingId);
      this.closeAllModals();
      await this.loadBookmarks();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败');
    }
  }

  async batchDelete() {
    if (this.selectedItems.size === 0) return;

    const confirmed = confirm(`确定要删除选中的 ${this.selectedItems.size} 个项目吗？`);
    if (!confirmed) return;

    try {
      const ids = Array.from(this.selectedItems);
      for (const id of ids) {
        await chrome.bookmarks.removeTree(id);
      }
      this.selectedItems.clear();
      this.updateQuickActions();
      await this.loadBookmarks();
    } catch (error) {
      console.error('批量删除失败:', error);
      alert('批量删除失败');
    }
  }

  openMoveModal() {
    if (this.selectedItems.size === 0) return;

    this.renderFolderTree();
    document.getElementById('moveModal').classList.add('show');
  }

  renderFolderTree() {
    const container = document.getElementById('folderTree');
    if (!container) return;

    const buildTree = (nodes, level = 0) => {
      return nodes.filter(n => !n.url).map(node => {
        const isDisabled = this.selectedItems.has(node.id);
        const paddingLeft = 12 + level * 20;

        return `
          <div class="tree-node ${isDisabled ? 'disabled' : ''} ${this.moveTargetId === node.id ? 'selected' : ''}"
               data-id="${node.id}" style="padding-left: ${paddingLeft}px">
            <span class="icon">📁</span>
            <span class="label">${node.title || '(无标题)'}</span>
          </div>
          ${node.children ? `<div class="tree-children">${buildTree(node.children, level + 1)}</div>` : ''}
        `;
      }).join('');
    };

    let html = `
      <div class="tree-node ${this.moveTargetId === '0' ? 'selected' : ''}" data-id="0" style="padding-left: 12px">
        <span class="icon">📚</span>
        <span class="label">书签栏</span>
      </div>
    `;

    html += buildTree(this.bookmarkTree);
    container.innerHTML = html;

    container.querySelectorAll('.tree-node:not(.disabled)').forEach(node => {
      node.addEventListener('click', () => {
        container.querySelectorAll('.tree-node').forEach(n => n.classList.remove('selected'));
        node.classList.add('selected');
        this.moveTargetId = node.dataset.id;
      });
    });
  }

  async confirmMove() {
    if (!this.moveTargetId || this.selectedItems.size === 0) {
      alert('请选择目标文件夹');
      return;
    }

    try {
      const ids = Array.from(this.selectedItems);
      for (const id of ids) {
        await chrome.bookmarks.move(id, { parentId: this.moveTargetId });
      }
      this.selectedItems.clear();
      this.updateQuickActions();
      this.closeAllModals();
      await this.loadBookmarks();
    } catch (error) {
      console.error('移动失败:', error);
      alert('移动失败');
    }
  }

  closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      modal.classList.remove('show');
    });
    this.currentEditingId = null;
    this.currentDeletingId = null;
    this.moveTargetId = null;
  }
}

let bookmarkManager;
document.addEventListener('DOMContentLoaded', () => {
  bookmarkManager = new BookmarkManager();
});
