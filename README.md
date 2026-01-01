# MarkdownUp - VSCode Markdown 预览助手

> Markdown 预览 + 富文本复制，支持图表渲染，可直接粘贴到语雀、飞书、CSDN 等平台

## 项目简介

MarkdownUp 是一个 Visual Studio Code 扩展插件，提供强大的 Markdown 预览功能，并支持将渲染后的内容（包括图片、图表）以富文本形式复制到剪贴板，可直接粘贴到在线文档平台。

### 核心功能

- **实时预览**：在 VSCode 中侧边栏预览 Markdown 渲染效果
- **图表支持**：内置 Mermaid 和 ECharts 图表渲染
- **代码高亮**：基于 highlight.js 的语法高亮
- **富文本复制**：一键复制渲染内容（含图片、图表）到剪贴板
- **Base64 嵌入**：本地图片自动转换为 Base64，无需外部图床

### 支持的图表类型

**Mermaid 图表**
- 流程图 (Flowchart)
- 序列图 (Sequence Diagram)
- 甘特图 (Gantt Chart)
- 类图 (Class Diagram)
- 状态图 (State Diagram)
- 实体关系图 (ER Diagram)

**ECharts 图表**
- 饼图 (Pie Chart)
- 柱状图 (Bar Chart)
- 折线图 (Line Chart)
- 散点图 (Scatter Chart)
- 等其他 ECharts 支持的图表

---

## 安装使用

### 前置要求

- VSCode >= 1.80.0

### 安装步骤

#### 方式一：从 VSIX 安装

```bash
# 下载最新版本
# 然后在 VSCode 中按 Ctrl+Shift+P
# 输入 "Extensions: Install from VSIX"
# 选择 markdownup-x.x.x.vsix 文件
```

#### 方式二：本地开发安装

```bash
# 克隆项目
git clone https://github.com/yourusername/markdownup.git
cd markdownup

# 安装依赖
npm install

# 编译
npm run compile

# 按 F5 启动扩展开发主机
```

---

## 使用方法

### 1. 打开预览

**方式一：命令面板**
1. 打开 Markdown 文件
2. 按 `Ctrl+Shift+P` 打开命令面板
3. 输入 "MarkdownUp: 打开预览"

**方式二：快捷键**
- `Ctrl+Shift+V` (Windows/Linux)
- `Cmd+Shift+V` (macOS)

**方式三：右键菜单**
- 在编辑器中右键选择 "MarkdownUp: 打开预览"

### 2. 复制富文本

1. 在预览面板中点击右上角 "📋 复制全部内容" 按钮
2. 内容（含图片、图表）自动复制到剪贴板
3. 在目标平台（语雀、飞书、CSDN 等）粘贴（Ctrl+V）

---

## 语法示例

### Markdown 基础语法

```markdown
# 一级标题
## 二级标题

**粗体** 和 *斜体*

- 列表项 1
- 列表项 2

[链接](https://example.com)
```

### Mermaid 流程图

\`\`\`mermaid
graph TD
    A[开始] --> B{判断}
    B -->|是| C[执行]
    B -->|否| D[跳过]
    C --> E[结束]
    D --> E
\`\`\`

### Mermaid 甘特图

\`\`\`mermaid
gantt
    title 项目开发计划
    dateFormat  YYYY-MM-DD
    section 需求分析
    需求讨论       :a1, 2024-01-01, 3d
    需求文档       :a2, after a1, 5d
    section 开发
    前端开发       :b1, 2024-01-09, 10d
    后端开发       :b2, 2024-01-09, 10d
\`\`\`

### ECharts 饼图

\`\`\`echarts
{
  "title": { "text": "访问来源统计" },
  "tooltip": { "trigger": "item" },
  "series": [{
    "name": "访问来源",
    "type": "pie",
    "radius": "60%",
    "data": [
      { "value": 335, "name": "搜索引擎" },
      { "value": 310, "name": "直接访问" },
      { "value": 234, "name": "邮件营销" }
    ]
  }]
}
\`\`\`

### 代码块（自动高亮）

\`\`\`javascript
function hello() {
    console.log("Hello, MarkdownUp!");
}
\`\`\`

---

## 技术栈

- **VSCode Extension API**：扩展开发框架
- **Marked.js**：Markdown 解析器
- **Highlight.js**：代码语法高亮
- **Mermaid.js**：流程图、时序图等图表渲染
- **ECharts**：专业数据可视化图表

---

## 开发指南

### 项目结构

```
markdownup/
├── src/
│   └── extension.ts        # 扩展入口
├── out/                     # 编译输出
├── package.json             # 项目配置
├── tsconfig.json            # TypeScript 配置
└── README.md                # 项目说明
```

### 开发命令

```bash
# 安装依赖
npm install

# 监听模式编译
npm run watch

# 编译
npm run compile

# 打包扩展
npm run package
```

### 打包发布

```bash
# 安装 vsce（如果没有）
npm install -g @vscode/vsce

# 打包为 .vsix 文件
vsce package

# 发布到市场
vsce publish
```

---

## 路线图

### 已完成 ✅
- [x] Markdown 基础预览
- [x] 代码语法高亮
- [x] Mermaid 图表渲染
- [x] ECharts 图表渲染
- [x] 本地图片显示
- [x] 富文本复制（含 Base64 图片）
- [x] 图表转换为图片复制

### 计划中 📋
- [ ] 主题切换（浅色/深色）
- [ ] 自定义样式支持
- [ ] 目录导航（TOC）
- [ ] 数学公式渲染（KaTeX）
- [ ] 导出为 PDF
- [ ] 更多图表主题

---

## 常见问题

### Q: 图片显示不出来？

**A**: 确保图片路径是相对于 Markdown 文件的路径：
```markdown
![图片](./images/photo.png)  ✅ 正确
![图片](C:\images\photo.png)  ❌ 错误
```

### Q: Mermaid 图表不显示？

**A**: 检查代码块语言标识是否正确：
````markdown
\`\`\`mermaid  ✅ 正确
\`\`\`js      ❌ 错误
graph TD
    A --> B
\`\`\`
````

### Q: ECharts 配置无效？

**A**: 确保 JSON 格式正确，可以使用 [ECharts 配置生成器](https://echarts.apache.org/zh/assistant.html) 验证。

### Q: 粘贴后图表丢失？

**A**: 图表已转换为图片，确保目标平台支持富文本粘贴。推荐使用语雀、飞书、CSDN 等平台。

---

## 贡献指南

欢迎提交 Issue 和 Pull Request！

### 开发流程

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

---

## 许可证

[MIT License](LICENSE)

---

## 联系方式

- 项目主页：[https://github.com/yourusername/markdownup](https://github.com/yourusername/markdownup)
- 问题反馈：[Issues](https://github.com/yourusername/markdownup/issues)

---

## 致谢

感谢以下开源项目：

- [Marked.js](https://marked.js.org/) - Markdown 解析
- [Highlight.js](https://highlightjs.org/) - 代码高亮
- [Mermaid.js](https://mermaid.js.org/) - 图表渲染
- [ECharts](https://echarts.apache.org/) - 数据可视化

---

**MarkdownUp** - 让 Markdown 写作更高效！ 🚀
