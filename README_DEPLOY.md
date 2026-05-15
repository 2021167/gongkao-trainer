# 岸上训练营部署说明

这个项目已经是纯静态网页，可以直接部署到任意静态托管平台。

## 推荐方案

### 1. Vercel
- 注册并登录 [Vercel](https://vercel.com/)
- 新建项目
- 上传这个文件夹里的所有文件
- 发布后会得到一个公开网址

### 2. Netlify
- 注册并登录 [Netlify](https://www.netlify.com/)
- 选择 `Add new site`
- 拖拽整个项目文件夹上传
- 发布后会得到一个公开网址

### 3. GitHub Pages
- 新建一个 GitHub 仓库
- 把 `index.html`、`styles.css`、`script.js` 上传到仓库根目录
- 在仓库设置里开启 `Pages`
- 选择从主分支发布
- 稍等几分钟后会得到一个可分享网址

## 项目文件

- `index.html`：页面结构
- `styles.css`：页面样式
- `script.js`：交互逻辑与本地存储
- `questions.js`：独立题库数据
- `vercel.json`：Vercel 配置
- `netlify.toml`：Netlify 配置

## 说明

这是前端静态站，不需要数据库或后端服务。
当前做题记录和复盘内容保存在浏览器本地 `localStorage` 中。
如果你以后希望“换设备也能同步数据”，就需要再加登录和云端存储。
