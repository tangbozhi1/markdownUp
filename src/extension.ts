/**
 * MarkdownUp - Markdown 预览助手
 * 纯预览功能，支持富文本复制
 */

import * as vscode from 'vscode';
import * as path from 'path';

let previewPanel: vscode.WebviewPanel | undefined;

/**
 * 激活扩展
 */
export function activate(context: vscode.ExtensionContext) {
    console.log('MarkdownUp Preview 已激活');

    // 注册预览命令
    const previewCommand = vscode.commands.registerCommand('markdownup.preview', () => {
        openPreview(context);
    });

    // 注册复制命令
    const copyCommand = vscode.commands.registerCommand('markdownup.copyRichText', () => {
        copyRichText();
    });

    context.subscriptions.push(previewCommand, copyCommand);
}

/**
 * 打开预览面板
 */
function openPreview(context: vscode.ExtensionContext) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showWarningMessage('请先打开一个文件');
        return;
    }

    // 如果面板已存在，显示它
    if (previewPanel) {
        previewPanel.reveal();
        updatePreview(context, editor.document);
        return;
    }

    // 创建新面板
    previewPanel = vscode.window.createWebviewPanel(
        'markdownupPreview',
        'MarkdownUp 预览',
        vscode.ViewColumn.Beside,
        {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
                vscode.Uri.joinPath(context.extensionUri, 'media'),
                vscode.Uri.file(path.dirname(editor.document.uri.fsPath))
            ]
        }
    );

    // 设置关闭时清理
    previewPanel.onDidDispose(() => {
        previewPanel = undefined;
    });

    // 更新预览
    updatePreview(context, editor.document);

    // 监听文档变化
    const updateOnDocumentChange = vscode.workspace.onDidChangeTextDocument(e => {
        if (e.document.uri.toString() === editor.document.uri.toString() && previewPanel) {
            updatePreview(context, e.document);
        }
    });

    previewPanel.onDidDispose(() => updateOnDocumentChange.dispose());
}

/**
 * 更新预览内容
 */
function updatePreview(context: vscode.ExtensionContext, document: vscode.TextDocument) {
    if (!previewPanel) return;

    const content = document.getText();
    const isMarkdown = document.languageId === 'markdown';
    const documentDir = path.dirname(document.uri.fsPath);

    previewPanel.webview.html = getWebviewContent(context, content, isMarkdown, documentDir, document.uri);

    // 处理消息
    previewPanel.webview.onDidReceiveMessage(async (message) => {
        switch (message.command) {
            case 'loadImage':
                const base64 = await loadLocalImage(message.path);
                if (previewPanel) {
                    previewPanel.webview.postMessage({ command: 'imageLoaded', imageId: message.imageId, base64 });
                }
                break;
            case 'showToast':
                vscode.window.showInformationMessage(message.text);
                break;
        }
    });
}

/**
 * 获取 Webview HTML
 */
function getWebviewContent(
    context: vscode.ExtensionContext,
    content: string,
    isMarkdown: boolean,
    documentDir: string,
    documentUri: vscode.Uri
): string {
    // 转换内容中的图片路径
    const processedContent = processImagePaths(content, documentUri, context);

    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MarkdownUp Preview</title>
    <script src="https://cdn.jsdelivr.net/npm/marked@11.0.0/marked.min.js"></script>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github.min.css">
    <script src="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/mermaid@10.8.0/dist/mermaid.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #24292e;
            max-width: 900px;
            margin: 0 auto;
            padding: 40px 20px;
            background: #fff;
        }
        h1, h2, h3, h4, h5, h6 {
            margin-top: 24px;
            margin-bottom: 16px;
            font-weight: 600;
            line-height: 1.25;
        }
        h1 { font-size: 2em; border-bottom: 1px solid #eaecef; padding-bottom: .3em; }
        h2 { font-size: 1.5em; border-bottom: 1px solid #eaecef; padding-bottom: .3em; }
        h3 { font-size: 1.25em; }
        p { margin-bottom: 16px; }
        code {
            padding: 0.2em 0.4em;
            margin: 0;
            font-size: 85%;
            background: rgba(175,184,193,0.2);
            border-radius: 6px;
        }
        pre {
            padding: 16px;
            overflow: auto;
            font-size: 85%;
            line-height: 1.45;
            background: #f6f8fa;
            border-radius: 6px;
            margin-bottom: 16px;
        }
        pre code { padding: 0; background: none; }
        blockquote {
            padding: 0 1em;
            color: #57606a;
            border-left: 0.25em solid #d0d7de;
            margin: 0 0 16px 0;
        }
        ul, ol { padding-left: 2em; margin-bottom: 16px; }
        table {
            border-spacing: 0;
            border-collapse: collapse;
            margin-bottom: 16px;
            width: 100%;
        }
        table th, table td {
            padding: 6px 13px;
            border: 1px solid #d0d7de;
        }
        table th { background: #f6f8fa; font-weight: 600; }
        img { max-width: 100%; height: auto; }
        hr {
            height: 0.25em;
            padding: 0;
            margin: 24px 0;
            background: #d0d7de;
            border: 0;
        }
        .copy-btn {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 10px 20px;
            background: #24292e;
            color: #fff;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            z-index: 1000;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        }
        .copy-btn:hover { background: #1b1f23; }
        .toast {
            position: fixed;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            background: #28a745;
            color: #fff;
            padding: 12px 24px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: fadeIn 0.3s ease;
            z-index: 1001;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translate(-50%, 10px); }
            to { opacity: 1; transform: translate(-50%, 0); }
        }
        .mermaid {
            background: #fff;
            padding: 20px;
            margin: 16px 0;
            border-radius: 6px;
            text-align: center;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 200px;
        }
    </style>
</head>
<body>
    <button class="copy-btn" onclick="copyRichText()">📋 复制全部内容</button>
    <div id="content"></div>

    <script>
        // 初始化
        const content = ${JSON.stringify(processedContent)};
        const isMarkdown = ${isMarkdown};

        // 渲染内容
        function render() {
            const container = document.getElementById('content');

            if (isMarkdown) {
                // 配置 marked 以正确处理代码块
                const renderer = new marked.Renderer();

                // 自定义代码块渲染
                renderer.code = function(code, language) {
                    // Mermaid 代码块特殊处理
                    if (language === 'mermaid') {
                        return '<pre class="mermaid">' + code + '</pre>';
                    }
                    // ECharts 代码块特殊处理
                    if (language === 'echarts') {
                        const chartId = 'echarts-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
                        return '<div class="echarts-chart" data-config="' + chartId + '" style="display:none">' + code + '</div>' +
                               '<div id="' + chartId + '" class="echarts-container" style="width:100%;height:400px;margin:20px 0;"></div>';
                    }
                    // 其他代码块使用默认渲染
                    const validLang = language && hljs.getLanguage(language) ? language : 'plaintext';
                    const highlighted = hljs.highlight(code, { language: validLang }).value;
                    return '<pre><code class="hljs language-' + validLang + '">' + highlighted + '</code></pre>';
                };

                marked.setOptions({ renderer });

                // 使用 marked 解析 Markdown
                container.innerHTML = marked.parse(content);
            } else {
                // 直接渲染 HTML
                container.innerHTML = content;
            }

            // 渲染 ECharts 图表
            container.querySelectorAll('.echarts-chart').forEach((configEl) => {
                const chartId = configEl.getAttribute('data-config');
                const chartDiv = document.getElementById(chartId);
                if (chartDiv && window.echarts) {
                    try {
                        const config = JSON.parse(configEl.textContent);
                        const chart = window.echarts.init(chartDiv);
                        chart.setOption(config);
                        // 响应式
                        window.addEventListener('resize', () => chart.resize());
                    } catch (error) {
                        console.error('ECharts 渲染失败:', error);
                        chartDiv.innerHTML = '<pre style="color:red;">ECharts 配置错误: ' + error.message + '</pre>';
                    }
                }
            });

            // 渲染 Mermaid 图表
            mermaid.initialize({
                startOnLoad: false,
                theme: 'default',
                securityLevel: 'loose',
                logLevel: 'error',
                // 流程图：禁用 HTML 标签（避免 CORS）
                flowchart: {
                    htmlLabels: false,
                    useMaxWidth: false
                },
                // 甘特图：确保正常显示，避免横向压缩
                gantt: {
                    useMaxWidth: false
                }
            });

            // 只处理 .mermaid 类的元素
            if (container.querySelector('.mermaid')) {
                mermaid.run({
                    querySelector: '.mermaid'
                }).catch(error => {
                    console.error('Mermaid 渲染失败:', error);
                });
            }
        }

        // 复制富文本
        async function copyRichText() {
            try {
                const container = document.getElementById('content');
                const clone = container.cloneNode(true);

                console.log('开始复制，图片数量:', clone.querySelectorAll('img').length);

                // 处理本地图片 - 转换为 Base64
                await processImages(clone);

                console.log('图片处理完成');

                // 处理图表 - 转为图片
                await processCharts(clone);

                console.log('图表处理完成');

                // 获取 HTML 和纯文本
                const html = clone.innerHTML;
                const text = clone.textContent;

                console.log('HTML 长度:', html.length);
                console.log('第一个图片:', html.match(/<img[^>]*>/)?.[0]);

                const blobHtml = new Blob([html], { type: 'text/html' });
                const blobText = new Blob([text], { type: 'text/plain' });

                await navigator.clipboard.write([
                    new ClipboardItem({ 'text/html': blobHtml, 'text/plain': blobText })
                ]);

                console.log('复制完成');
                showToast();
            } catch (error) {
                console.error('复制失败:', error);
                alert('复制失败: ' + error.message);
            }
        }

        // 处理图片 - 转换为 Base64
        async function processImages(container) {
            const images = Array.from(container.querySelectorAll('img'));
            console.log('找到图片:', images.length);

            for (let i = 0; i < images.length; i++) {
                const img = images[i];
                const src = img.src;
                console.log('处理图片', i, ':', src.substring(0, 80) + '...');

                // 检测本地图片（多种 VSCode 协议格式）
                const isLocalImage = src.startsWith('vscode-webview://') ||
                                    src.startsWith('https://file+.vscode-resource.vscode-cdn.net/') ||
                                    src.startsWith('https://file+.vscode-resource.vscode-cdn.net/') ||
                                    src.includes('vscode-resource.vscode-cdn.net');

                if (isLocalImage) {
                    try {
                        console.log('识别为本地图片，开始转换...');
                        const base64 = await loadImage(src);
                        console.log('转换成功，Base64 长度:', base64.length);
                        img.src = base64;
                    } catch (error) {
                        console.error('图片转换失败:', error);
                    }
                } else {
                    console.log('跳过非本地图片');
                }
            }
        }

        // 获取 vscode API 对象
        const vscodeApi = typeof acquireVsCodeApi !== 'undefined' ? acquireVsCodeApi() : null;

        // 加载图片
        function loadImage(src) {
            return new Promise((resolve, reject) => {
                if (!vscodeApi) {
                    reject(new Error('vscode API 不可用'));
                    return;
                }

                const imageId = Date.now() + Math.random();
                console.log('请求加载图片:', src.substring(0, 50));
                vscodeApi.postMessage({ command: 'loadImage', path: src, imageId });

                const handler = (e) => {
                    if (e.data.command === 'imageLoaded' && e.data.imageId === imageId) {
                        window.removeEventListener('message', handler);
                        if (e.data.base64) {
                            console.log('收到 Base64 响应，长度:', e.data.base64.length);
                            resolve(e.data.base64);
                        } else {
                            reject(new Error('图片加载失败'));
                        }
                    }
                };

                // 超时处理
                setTimeout(() => {
                    window.removeEventListener('message', handler);
                    reject(new Error('图片加载超时'));
                }, 10000);

                window.addEventListener('message', handler);
            });
        }

        // 处理图表
        async function processCharts(container) {
            // 处理 ECharts 图表
            const echartsContainers = container.querySelectorAll('.echarts-container');
            for (const chartDiv of echartsContainers) {
                try {
                    const chartId = chartDiv.id;
                    const originalChart = document.getElementById(chartId);

                    if (originalChart && window.echarts) {
                        // 获取原始图表实例
                        const chartInstance = window.echarts.getInstanceByDom(originalChart);

                        if (chartInstance) {
                            // 导出为图片
                            const dataURL = chartInstance.getDataURL({
                                type: 'png',
                                pixelRatio: 2,
                                backgroundColor: '#fff'
                            });

                            // 创建 img 元素替换
                            const newImg = document.createElement('img');
                            newImg.src = dataURL;
                            newImg.style.cssText = 'max-width: 100%; height: auto;';
                            chartDiv.replaceWith(newImg);
                        }
                    }
                } catch (error) {
                    console.error('ECharts 转换失败:', error);
                }
            }

            // 处理 Mermaid 图表
            const charts = container.querySelectorAll('.mermaid');

            console.log('找到 Mermaid 图表数量:', charts.length);

            // 等待 Mermaid 渲染完成
            await mermaid.run();

            for (let i = 0; i < charts.length; i++) {
                const chart = charts[i];
                console.log('处理图表', i + 1);

                try {
                    const svg = chart.querySelector('svg');
                    console.log('找到 SVG?', !!svg);

                    if (svg) {
                        // 获取 SVG 尺寸
                        const svgRect = svg.getBoundingClientRect();
                        const width = Math.ceil(svgRect.width || svg.viewBox.baseVal.width || 800);
                        const height = Math.ceil(svgRect.height || svg.viewBox.baseVal.height || 400);

                        console.log('SVG 尺寸:', width, 'x', height);

                        // 尝试转换的函数
                        const tryConvert = async (cleanSvg = false) => {
                            let targetSvg = svg;

                            if (cleanSvg) {
                                // 克隆并清理 SVG
                                targetSvg = svg.cloneNode(true);

                                // 移除可能导致 CORS 的 foreignObject
                                const foreignObjects = targetSvg.querySelectorAll('foreignObject');
                                console.log('移除 foreignObject 数量:', foreignObjects.length);
                                foreignObjects.forEach(obj => obj.remove());

                                // 移除可能导致 CORS 的 image 标签（外部图片）
                                const images = targetSvg.querySelectorAll('image[href]');
                                console.log('移除外部 image 数量:', images.length);
                                images.forEach(img => img.remove());
                            }

                            // 序列化 SVG
                            const serializer = new XMLSerializer();
                            let svgData = serializer.serializeToString(targetSvg);

                            // 确保有正确的命名空间
                            if (!svgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
                                svgData = svgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
                            }
                            if (!svgData.includes('xmlns:xlink')) {
                                svgData = svgData.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
                            }

                            // 创建 SVG Blob
                            const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
                            const url = URL.createObjectURL(svgBlob);

                            // 使用 Canvas 转换
                            const canvas = document.createElement('canvas');
                            canvas.width = width;
                            canvas.height = height;
                            const ctx = canvas.getContext('2d');

                            if (ctx) {
                                // 填充白色背景
                                ctx.fillStyle = '#ffffff';
                                ctx.fillRect(0, 0, canvas.width, canvas.height);

                                // 创建 Image 并加载 SVG
                                const img = new Image();
                                img.crossOrigin = 'anonymous';

                                await new Promise((resolve, reject) => {
                                    img.onload = () => {
                                        try {
                                            ctx.drawImage(img, 0, 0, width, height);
                                            resolve();
                                        } catch (e) {
                                            reject(new Error('Canvas 绘制失败: ' + e.message));
                                        }
                                    };
                                    img.onerror = (e) => reject(new Error('Image 加载失败'));
                                    img.src = url;
                                });

                                // 清理 Blob URL
                                URL.revokeObjectURL(url);

                                // 转换为 PNG Data URI
                                const pngDataUrl = canvas.toDataURL('image/png');
                                console.log('PNG Data URI 长度:', pngDataUrl.length);

                                return pngDataUrl;
                            }
                        };

                        let pngDataUrl;
                        try {
                            // 第一次尝试：直接转换
                            pngDataUrl = await tryConvert(false);
                            console.log('图表', i + 1, '转换成功 (PNG - 原始)');
                        } catch (firstError) {
                            console.log('图表', i + 1, '第一次转换失败:', firstError.message);
                            console.log('图表', i + 1, '尝试清理后重试...');

                            // 第二次尝试：清理后转换
                            try {
                                pngDataUrl = await tryConvert(true);
                                console.log('图表', i + 1, '转换成功 (PNG - 清理后)');
                            } catch (secondError) {
                                console.error('图表', i + 1, '清理后仍然失败:', secondError);
                                throw secondError;
                            }
                        }

                        // 创建 img 元素
                        const newImg = document.createElement('img');
                        newImg.src = pngDataUrl;
                        newImg.style.cssText = 'max-width: 100%; height: auto;';
                        newImg.setAttribute('alt', 'Mermaid 图表');
                        chart.replaceWith(newImg);
                    }
                } catch (error) {
                    console.error('Mermaid 图表', i + 1, '转换失败:', error);

                    // 降级方案：使用 SVG Data URI（但会很大）
                    try {
                        console.log('图表', i + 1, '尝试降级方案 (SVG Data URI)');
                        const svg = chart.querySelector('svg');
                        if (svg) {
                            const svgData = new XMLSerializer().serializeToString(svg);
                            const base64Data = btoa(unescape(encodeURIComponent(svgData)));
                            const svgDataUrl = 'data:image/svg+xml;base64,' + base64Data;

                            const newImg = document.createElement('img');
                            newImg.src = svgDataUrl;
                            newImg.style.cssText = 'max-width: 100%; height: auto;';
                            chart.replaceWith(newImg);

                            console.log('图表', i + 1, '降级方案成功 (SVG Data URI)');
                        }
                    } catch (fallbackError) {
                        console.error('图表', i + 1, '降级方案也失败:', fallbackError);
                    }
                }
            }

            console.log('所有 Mermaid 图表处理完成');
        }

        // 显示提示
        function showToast() {
            // 创建 toast 元素
            const toast = document.createElement('div');
            toast.textContent = '✅ 已复制到剪贴板';
            toast.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:#28a745;color:#fff;padding:12px 24px;border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,0.15);z-index:9999;';
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2000);
        }

        // 页面加载完成后渲染
        window.addEventListener('DOMContentLoaded', render);
    </script>
</body>
</html>`;
}

/**
 * 处理图片路径 - 转换为 vscode-webview URI
 */
function processImagePaths(content: string, documentUri: vscode.Uri, context: vscode.ExtensionContext): string {
    // 处理 Markdown 图片: ![alt](path)
    let result = content.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, imagePath) => {
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('data:')) {
            return match;
        }

        // 转换相对路径为绝对路径
        const absolutePath = path.join(path.dirname(documentUri.fsPath), imagePath);
        const uri = vscode.Uri.file(absolutePath);
        const webviewUri = getWebviewUri(uri, context);

        return `![${alt}](${webviewUri})`;
    });

    // 处理 HTML img: <img src="path">
    result = result.replace(/<img([^>]+)src=["']([^"']+)["']([^>]*)>/gi, (match, before, imagePath, after) => {
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('data:')) {
            return match;
        }

        const absolutePath = path.join(path.dirname(documentUri.fsPath), imagePath);
        const uri = vscode.Uri.file(absolutePath);
        const webviewUri = getWebviewUri(uri, context);

        return `<img${before}src="${webviewUri}"${after}>`;
    });

    return result;
}

/**
 * 获取 Webview URI
 */
function getWebviewUri(uri: vscode.Uri, context: vscode.ExtensionContext): string {
    // 使用 VSCode 的 webview.asWebviewUri
    if (previewPanel) {
        return previewPanel.webview.asWebviewUri(uri).toString();
    }

    // 降级方案：返回文件 URI
    return uri.toString();
}

/**
 * 复制富文本命令
 */
function copyRichText() {
    if (!previewPanel) {
        vscode.window.showWarningMessage('请先打开预览面板');
        return;
    }

    previewPanel.webview.postMessage({ command: 'copy' });
}

/**
 * 读取本地图片为 Base64
 */
async function loadLocalImage(imagePath: string): Promise<string> {
    try {
        console.log('loadLocalImage 输入:', imagePath.substring(0, 100));

        let fsPath = imagePath;

        // 处理 vscode-webview:// 协议
        if (imagePath.startsWith('vscode-webview://')) {
            const match = imagePath.match(/vscode-webview:\/\/[0-9a-f-]+\/(.+)/);
            if (match) {
                fsPath = '/' + decodeURIComponent(match[1]);
            }
        }
        // 处理 vscode-resource.vscode-cdn.net 格式
        else if (imagePath.includes('vscode-resource.vscode-cdn.net')) {
            // 提取路径部分，例如: c%3A/Users/... → C:\Users\
            const match = imagePath.match(/vscode-resource\.vscode-cdn\.net\/(.+)/);
            if (match) {
                // URL 解码并转换 Windows 路径格式
                fsPath = decodeURIComponent(match[1]);
                // 处理 c%3A → C: 格式
                fsPath = fsPath.replace(/^([a-z])%3A/, '$1:');
                // 替换 / 为 \
                fsPath = fsPath.replace(/\//g, '\\');
            }
        }

        console.log('解析后的文件路径:', fsPath);

        const uri = vscode.Uri.file(fsPath);
        const data = await vscode.workspace.fs.readFile(uri);
        const ext = path.extname(fsPath).toLowerCase();
        const mimeTypes: Record<string, string> = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.webp': 'image/webp'
        };

        const mimeType = mimeTypes[ext] || 'image/png';
        const base64 = Buffer.from(data).toString('base64');

        return `data:${mimeType};base64,${base64}`;
    } catch (error) {
        console.error('读取图片失败:', error);
        return imagePath;
    }
}

/**
 * 停用扩展
 */
export function deactivate() {
    console.log('MarkdownUp Preview 已停用');
}
