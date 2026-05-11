# 📚 Chrome书签管理器

一个简洁高效的 Chrome 浏览器书签管理扩展插件，支持全页面视图，方便管理大量书签。

## ✨ 功能特性

### 两种视图模式

#### 1. 弹窗视图 (Popup)
- 轻量快速，适合日常快速访问
- 基本的书签管理功能
- **一键打开全页面视图**

#### 2. 全页面视图 (Fullpage) ⭐ 新功能
- **所有书签平铺展开**，一目了然
- **树形/平铺双视图**切换
- **批量选择**和批量操作
- **全局搜索**，快速定位
- **文件夹导航**，快速切换
- **拖拽排序**（即将支持）

### 核心功能

- 📖 **书签浏览** - 以文件夹层级方式浏览所有书签
- 🔍 **智能搜索** - 快速搜索书签标题和网址
- ➕ **添加书签** - 一键添加当前页面到书签
- 📁 **文件夹管理** - 创建、重命名、删除文件夹
- ✏️ **编辑功能** - 修改书签标题和网址
- 🗑️ **删除功能** - 删除书签或文件夹（含确认对话框）
- 🖱️ **拖拽排序** - 拖拽书签进行排序或移动到文件夹
- 🎨 **精美界面** - 现代化 UI 设计，渐变色头部

## 📦 安装方法

### 方式一：开发者模式加载

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启右上角的「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目文件夹 (`bookmarks`)
5. 插件图标将出现在 Chrome 工具栏中

### 方式二：打包安装（可选）

1. 在 `chrome://extensions/` 页面
2. 点击「打包扩展程序」
3. 选择项目文件夹并生成 `.crx` 安装包

## 🖼️ 生成图标

项目包含一个图标生成器工具：

1. 用浏览器打开 `icons/generate-icons.html`
2. 点击「生成图标」预览效果
3. 点击「下载所有图标」保存到 `icons/` 文件夹
4. 确保生成以下文件：
   - `icon16.png`
   - `icon32.png`
   - `icon48.png`
   - `icon128.png`

## 🎯 使用指南

### 添加书签
- 点击「+ 添加」按钮将当前页面添加为书签
- 书签将保存到当前浏览的文件夹中

### 浏览书签
- 点击文件夹进入查看内容
- 点击面包屑导航返回上级
- 使用搜索框全局搜索书签

### 管理书签
- 悬停书签显示编辑和删除按钮
- 拖拽书签进行排序或移动
- 文件夹可直接点击进入

### 创建文件夹
- 点击文件夹图标新建文件夹
- 输入名称后点击确认

## 🔧 技术栈

- **HTML5** - 结构
- **CSS3** - 样式（渐变、动画、Flexbox）
- **JavaScript** - 功能逻辑
- **Chrome Extension API**:
  - `chrome.bookmarks` - 书签管理
  - `chrome.tabs` - 标签页操作
  - `chrome.storage` - 数据存储

## 📝 文件结构

```
bookmarks/
├── manifest.json      # 扩展配置
├── popup.html         # 弹出窗口 HTML
├── popup.css          # 样式文件
├── popup.js           # 主逻辑脚本
├── background.js      # 后台服务脚本
├── icons/             # 图标文件夹
│   ├── generate-icons.html  # 图标生成器
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md          # 说明文档
```

## 🔄 更新日志

### v1.0.0 (2024-01-XX)
- 初始版本发布
- 实现书签 CRUD 操作
- 添加搜索和拖拽功能
- 支持文件夹管理

## 🐛 常见问题

**Q: 插件无法加载？**  
A: 请确保「开发者模式」已开启，并选择正确的文件夹。

**Q: 图标不显示？**  
A: 请先运行图标生成器，将 PNG 文件保存到 icons 文件夹。

**Q: 无法添加书签？**  
A: 确保授予了书签权限，尝试重新加载插件。

## 📄 许可证

MIT License

Copyright (c) 2024

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

Made with ❤️ for Chrome users
