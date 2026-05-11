// 全局状态
let currentFolderId = '0';
let bookmarkTree = [];
let folderStack = [{ id: '0', title: '书签栏' }];
let currentEditingId = null;
let currentDeletingId = null;
let draggedItem = null;

// DOM 元素
const bookmarksContainer = document.getElementById('bookmarksContainer');
const breadcrumb = document.getElementById('breadcrumb');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const emptyState = document.getElementById('emptyState');
const editModal = document.getElementById('editModal');
const confirmModal = document.getElementById('confirmModal');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  loadBookmarks();
  setupEventListeners();
});

// 加载书签
function loadBookmarks() {
  chrome.bookmarks.getTree((tree) => {
    bookmarkTree = tree[0].children;
    renderBookmarks();
  });
}

// 渲染书签列表
function renderBookmarks() {
  const searchTerm = searchInput.value.toLowerCase().trim();

  if (searchTerm) {
    // 搜索模式
    searchBookmarks(searchTerm);
  } else {
    // 正常浏览模式
    renderFolder(currentFolderId);
  }
}

// 渲染文件夹内容
function renderFolder(folderId) {
  chrome.bookmarks.getChildren(folderId, (bookmarks) => {
    if (bookmarks.length === 0) {
      showEmptyState();
    } else {
      hideEmptyState();
      renderBookmarkList(bookmarks);
    }
    updateBreadcrumb();
  });
}

// 搜索书签
function searchBookmarks(searchTerm) {
  chrome.bookmarks.search(searchTerm, (results) => {
    // 排除根目录和书签栏本身
    const filtered = results.filter(b => b.id > '1');

    if (filtered.length === 0) {
      bookmarksContainer.innerHTML = `
        <div class="empty-state" style="display: block;">
          <div class="empty-icon">🔍</div>
          <p>未找到匹配的书签</p>
        </div>
      `;
    } else {
      renderBookmarkList(filtered, true);
    }
  });
}

// 渲染书签列表
function renderBookmarkList(bookmarks, isSearch = false) {
  bookmarksContainer.innerHTML = '';

  // 分类：文件夹在前，书签在后
  const folders = bookmarks.filter(b => !b.url);
  const links = bookmarks.filter(b => b.url);

  [...folders, ...links].forEach(bookmark => {
    const item = createBookmarkElement(bookmark, isSearch);
    bookmarksContainer.appendChild(item);
  });
}

// 创建书签元素
function createBookmarkElement(bookmark, isSearch = false) {
  const div = document.createElement('div');
  const isFolder = !bookmark.url;

  div.className = `bookmark-item ${isFolder ? 'folder-item' : ''}`;
  div.dataset.id = bookmark.id;
  div.draggable = true;

  // 图标
  const iconDiv = document.createElement('div');
  iconDiv.className = 'bookmark-icon';
  if (isFolder) {
    iconDiv.textContent = '📁';
  } else {
    iconDiv.innerHTML = `<img src="https://www.google.com/s2/favicons?domain=${new URL(bookmark.url).hostname}&size=16" alt="">`;
  }

  // 信息
  const infoDiv = document.createElement('div');
  infoDiv.className = 'bookmark-info';

  const titleDiv = document.createElement('div');
  titleDiv.className = 'bookmark-title';
  titleDiv.textContent = bookmark.title || '(无标题)';
  titleDiv.title = bookmark.title;

  infoDiv.appendChild(titleDiv);

  if (!isFolder) {
    const urlDiv = document.createElement('div');
    urlDiv.className = 'bookmark-url';
    urlDiv.textContent = bookmark.url;
    urlDiv.title = bookmark.url;
    infoDiv.appendChild(urlDiv);
  }

  // 操作按钮
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'bookmark-actions';

  if (isFolder) {
    const openBtn = document.createElement('button');
    openBtn.className = 'btn-icon';
    openBtn.textContent = '▶';
    openBtn.title = '打开文件夹';
    openBtn.onclick = (e) => {
      e.stopPropagation();
      openFolder(bookmark.id, bookmark.title);
    };
    actionsDiv.appendChild(openBtn);
  } else {
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-icon';
    editBtn.textContent = '✏️';
    editBtn.title = '编辑';
    editBtn.onclick = (e) => {
      e.stopPropagation();
      openEditModal(bookmark);
    };
    actionsDiv.appendChild(editBtn);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-icon';
  deleteBtn.textContent = '🗑️';
  deleteBtn.title = '删除';
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    openDeleteModal(bookmark);
  };
  actionsDiv.appendChild(deleteBtn);

  div.appendChild(iconDiv);
  div.appendChild(infoDiv);
  div.appendChild(actionsDiv);

  // 点击事件
  div.onclick = () => {
    if (isFolder) {
      openFolder(bookmark.id, bookmark.title);
    } else {
      chrome.tabs.create({ url: bookmark.url });
    }
  };

  // 拖拽事件
  div.addEventListener('dragstart', handleDragStart);
  div.addEventListener('dragover', handleDragOver);
  div.addEventListener('drop', handleDrop);
  div.addEventListener('dragend', handleDragEnd);

  return div;
}

// 打开文件夹
function openFolder(folderId, folderTitle) {
  currentFolderId = folderId;
  folderStack.push({ id: folderId, title: folderTitle });
  renderBookmarks();
}

// 更新面包屑
function updateBreadcrumb() {
  breadcrumb.innerHTML = '';

  folderStack.forEach((folder, index) => {
    if (index > 0) {
      const separator = document.createElement('span');
      separator.className = 'breadcrumb-separator';
      separator.textContent = '>';
      breadcrumb.appendChild(separator);
    }

    const span = document.createElement('span');
    span.className = 'breadcrumb-item';
    if (index === folderStack.length - 1) {
      span.classList.add('active');
    }
    span.textContent = folder.title || '书签栏';
    span.dataset.id = folder.id;

    if (index < folderStack.length - 1) {
      span.onclick = () => {
        folderStack = folderStack.slice(0, index + 1);
        currentFolderId = folder.id;
        renderBookmarks();
      };
    }

    breadcrumb.appendChild(span);
  });
}

// 显示/隐藏空状态
function showEmptyState() {
  bookmarksContainer.innerHTML = '';
  bookmarksContainer.style.display = 'none';
  emptyState.style.display = 'block';
}

function hideEmptyState() {
  bookmarksContainer.style.display = 'block';
  emptyState.style.display = 'none';
}

// 编辑相关
function openEditModal(bookmark) {
  currentEditingId = bookmark.id;
  const isFolder = !bookmark.url;

  document.getElementById('modalTitle').textContent = isFolder ? '编辑文件夹' : '编辑书签';
  document.getElementById('editTitle').value = bookmark.title || '';
  document.getElementById('urlGroup').style.display = isFolder ? 'none' : 'block';

  if (!isFolder) {
    document.getElementById('editUrl').value = bookmark.url || '';
  }

  editModal.style.display = 'flex';
}

function closeEditModal() {
  editModal.style.display = 'none';
  currentEditingId = null;
}

function saveEdit() {
  const title = document.getElementById('editTitle').value.trim();
  const url = document.getElementById('editUrl').value.trim();

  if (!title) {
    alert('请输入标题');
    return;
  }

  if (currentEditingId) {
    const updates = { title };
    if (url) updates.url = url;

    chrome.bookmarks.update(currentEditingId, updates, () => {
      closeEditModal();
      loadBookmarks();
    });
  }
}

// 删除相关
function openDeleteModal(bookmark) {
  currentDeletingId = bookmark.id;
  const isFolder = !bookmark.url;
  const name = bookmark.title || '(无标题)';

  document.getElementById('confirmMessage').textContent =
    `确定要删除"${name}"${isFolder ? '及其所有内容' : ''}吗？`;

  confirmModal.style.display = 'flex';
}

function closeDeleteModal() {
  confirmModal.style.display = 'none';
  currentDeletingId = null;
}

function confirmDelete() {
  if (currentDeletingId) {
    chrome.bookmarks.removeTree(currentDeletingId, () => {
      closeDeleteModal();
      loadBookmarks();
    });
  }
}

// 添加书签
function addCurrentPage() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      const tab = tabs[0];
      chrome.bookmarks.create({
        parentId: currentFolderId,
        title: tab.title,
        url: tab.url
      }, () => {
        loadBookmarks();
      });
    }
  });
}

// 添加文件夹
function addFolder() {
  const title = prompt('请输入文件夹名称:', '新文件夹');
  if (title && title.trim()) {
    chrome.bookmarks.create({
      parentId: currentFolderId,
      title: title.trim()
    }, () => {
      loadBookmarks();
    });
  }
}

// 拖拽功能
function handleDragStart(e) {
  draggedItem = this;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', this.dataset.id);
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';

  const target = e.currentTarget;
  if (target !== draggedItem && target.classList.contains('bookmark-item')) {
    target.classList.add('drag-over');
  }
}

function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();

  const target = e.currentTarget;
  target.classList.remove('drag-over');

  if (target === draggedItem) return;

  const draggedId = e.dataTransfer.getData('text/plain');
  const targetId = target.dataset.id;

  // 判断目标是文件夹还是书签
  chrome.bookmarks.get(targetId, (results) => {
    if (results[0] && !results[0].url) {
      // 目标是文件夹，移动进去
      chrome.bookmarks.move(draggedId, { parentId: targetId }, () => {
        loadBookmarks();
      });
    } else {
      // 目标是书签，交换位置
      chrome.bookmarks.move(draggedId, { parentId: currentFolderId, index: parseInt(target.dataset.index) }, () => {
        loadBookmarks();
      });
    }
  });
}

function handleDragEnd(e) {
  this.classList.remove('dragging');
  document.querySelectorAll('.bookmark-item').forEach(item => {
    item.classList.remove('drag-over');
  });
  draggedItem = null;
}

// 事件监听
function setupEventListeners() {
  // 添加书签
  document.getElementById('addBookmarkBtn').addEventListener('click', addCurrentPage);
  document.getElementById('emptyAddBtn').addEventListener('click', addCurrentPage);

  // 添加文件夹
  document.getElementById('addFolderBtn').addEventListener('click', addFolder);

  // 搜索
  searchInput.addEventListener('input', () => {
    clearSearchBtn.style.display = searchInput.value ? 'block' : 'none';
    renderBookmarks();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearSearchBtn.style.display = 'none';
    renderBookmarks();
  });

  // 编辑模态框
  document.getElementById('cancelEdit').addEventListener('click', closeEditModal);
  document.getElementById('saveEdit').addEventListener('click', saveEdit);

  // 删除模态框
  document.getElementById('cancelDelete').addEventListener('click', closeDeleteModal);
  document.getElementById('confirmDelete').addEventListener('click', confirmDelete);

  // 点击模态框外部关闭
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
  });

  confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) closeDeleteModal();
  });

  // 打开全页面视图
  const openFullPageBtn = document.getElementById('openFullPage');
  if (openFullPageBtn) {
    openFullPageBtn.addEventListener('click', () => {
      chrome.tabs.create({
        url: chrome.runtime.getURL('fullpage.html')
      });
      window.close();
    });
  }
}
