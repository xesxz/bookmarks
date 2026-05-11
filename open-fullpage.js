// 快速打开全页面书签管理器
// 使用方法：在浏览器控制台运行此代码
// 或添加到收藏夹：javascript:(function(){...})()

(function() {
  // 检测是否在Chrome扩展环境中
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
    // 在扩展内部打开
    window.open(chrome.runtime.getURL('fullpage.html'), '_blank');
  } else {
    // 尝试通过扩展ID打开（需要替换为实际的扩展ID）
    // chrome-extension://YOUR_EXTENSION_ID/fullpage.html
    alert('请通过Chrome扩展图标打开书签管理器');
  }
})();

// 收藏夹快捷方式（复制以下内容到地址栏前的"添加收藏夹"）
// javascript:(function(){if(typeof chrome!=='undefined'&&chrome.runtime&&chrome.runtime.getURL){window.open(chrome.runtime.getURL('fullpage.html'),'_blank');}else{alert('请通过Chrome扩展图标打开');}})();
