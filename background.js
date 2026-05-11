// 后台服务脚本

// 安装时初始化
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('书签管理器已安装');
    // 可以在这里添加初始化逻辑
  }

  // 创建右键菜单
  chrome.contextMenus.create({
    id: 'open-fullpage',
    title: '打开全页面书签管理器',
    contexts: ['action']
  });
});

// 监听书签变化
chrome.bookmarks.onCreated.addListener((id, bookmark) => {
  console.log('书签已创建:', bookmark.title);
});

chrome.bookmarks.onRemoved.addListener((id, removeInfo) => {
  console.log('书签已删除:', id);
});

chrome.bookmarks.onChanged.addListener((id, changeInfo) => {
  console.log('书签已修改:', changeInfo);
});

chrome.bookmarks.onMoved.addListener((id, moveInfo) => {
  console.log('书签已移动:', moveInfo);
});

// 右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'open-fullpage') {
    openFullPage();
  }
});

// 打开全页面书签管理器
function openFullPage() {
  chrome.tabs.create({
    url: chrome.runtime.getURL('fullpage.html')
  });
}

// 监听命令（快捷键）
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-fullpage') {
    openFullPage();
  }
});

// 监听消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openFullPage') {
    openFullPage();
    sendResponse({ success: true });
    return true;
  }

  if (request.action === 'getBookmarkTree') {
    chrome.bookmarks.getTree((tree) => {
      sendResponse({ tree });
    });
    return true;
  }

  if (request.action === 'createBookmark') {
    chrome.bookmarks.create({
      parentId: request.parentId,
      title: request.title,
      url: request.url
    }, (bookmark) => {
      sendResponse({ bookmark });
    });
    return true;
  }
});
