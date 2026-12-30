# UI 设计

+ 设计工具：FigmaMCP
+ 新版前端对应 [V2 网站全页](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=12-115)，原稿仍在同一文件的前两页。
+ PRD 2 主页设计稿：[桌面端 1440px](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=1-12) · [移动端 768px](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=1-13) · [组件与动效示例](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=4-141)
+ 原有链接：[优秀参考设计 2](https://www.figma.com/design/5OSXqkjaYyuLKODG5E9rxb/%E4%BC%98%E7%A7%80%E5%8F%82%E8%80%83%E8%AE%BE%E8%AE%A1-2?node-id=1-2&t=9ZBWbHw2kRBTtBce-1)

## 页面

1. 个人主页Home
 + 全屏摄影作品轮播
 + 工作室名称及英文宣传语
 + 顶部导航栏
 + 向下滚动时有自然的渐入动画
 + 精选作品展示

2. 作品集 Portfolio
 + 瀑布流图片布局
 + 支持按照人像，情侣，旅行，全部进行分类筛选
 + 点击图片可以全屏查看
 + 支持左右切换图片以及关闭预览

3. 关于我 About
 + 摄影师个人照片
 + 个人介绍
 + 摄影经历及理念

4. 联系预约 Contact
 + 姓名
 + 联系方式
 + 预约日期
 + 留言内容
 + 提交前进行表单验证


## 语言

+ 简体中文


## 设备

+ 每个页面设计 Desktop（1440px）和 Mobile（768px）两套 UI，切换断点为 768px
+ Desktop 和 Mobile 都支持响应式

## 视觉要求
 + 主色调为米白色，黑色，浅灰色
 + 英文字体有艺术感
 + 图片悬停时有轻微放大效果
 + 不要花里胡哨的颜色和过多的装饰
 + 简约，留白多一点，图片大一点，整体要有高级感

## PRD 3 前端重做

新前端基于五个参考重新排版，保留 PRD 2 的 Figma 原稿供对照。

### Figma V2

| 全页分区 | 首页 | 作品集 | 关于我 | 联系预约 |
| --- | --- | --- | --- | --- |
| [桌面 1440](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=15-3234) | [首页](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-517) | [作品集](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-694) | [关于我](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-874) | [联系预约](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-992) |
| [移动 768](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=15-3239) | [首页](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-2747) | [作品集](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-2917) | [关于我](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-3095) | [联系预约](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-3211) |
| [手机 390](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=15-3244) | [首页](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-1832) | [作品集](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-1969) | [关于我](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-2063) | [联系预约](https://www.figma.com/design/46QOsJVJ6HEgw1wSKhnLRa/LUMI-STUDIO?node-id=13-2113) |

每行按宽度分组，从左到右依次是网站全页、作品分类、标识与复用组件、轮播状态、全屏查看。原型从各宽度的首页进入，可切换页面、轮播和作品分类，点开照片后可在当前组内翻页。

画板使用前端的 10 张示例照片，英文使用 Cormorant Garamond 与 DM Sans。中文分别用 Noto Sans SC 和 Noto Serif SC 代替系统字体。滚动入场、触控手势、表单校验和预约单复制等行为以实际前端为准。

### 前端截图

| 页面 | 桌面 1440 | 手机 390 |
| --- | --- | --- |
| 首屏 | [桌面首屏](frontend/lumi-1440.png) | [手机首屏](frontend/lumi-390.png) |
| 主页 | [桌面全页](frontend/lumi-full-1440.png) | [手机全页](frontend/lumi-full-390.png) |
| 作品集 | [桌面相册](frontend/lumi-portfolio-1440.png) | [手机相册](frontend/lumi-portfolio-390.png) |

- 首屏沿用 Vistora 的全幅照片和 Minimalist Model Portfolio 的简洁导航。人像、情侣、旅行各一帧。标题分两行，桌面靠左，手机下移，按画面调节裁切焦点。
- 精选区借鉴 STILL 的米白画册排版。采用 Erin Calder Lite 的轻量滚动节奏，真实进入视口时渐入。系统开启减少动态效果时停用自动播放和动画。
- 作品集借鉴 Hugo Gallery 的分类浏览和全屏看图方式。瀑布流用桌面三列、窄屏两列。分类筛选后只在当前组内翻图。
- 英文标题使用 Cormorant Garamond 正体和斜体，辅助英文使用 DM Sans，中文采用系统字体。字体与照片由站点本地提供。

## PRD 2 主页设计交接

- 首屏高度以可视窗口为准。桌面稿首屏为 1440 × 900，移动稿为 768 × 1130。缩窄屏幕时保留人物面部和标题间距，导航与底部控件保持可点。
- 轮播依次展示情侣、人像、旅行。停留 5 秒，自动切换时交叉淡化 850ms，手动切换 550ms。标题、导航固定在首屏内部，不随照片切换。
- 精选作品在桌面端采用错落双列和居中横幅，移动端按人像、旅行、情侣纵向排列。鼠标悬停时照片在原窗口内放大 4.5%，过渡 480ms。
- 前端在作品进入视口 15% 时触发一次 700ms 淡入，从下方 24px 移至原位。开启减少动态效果时直接显示。Figma 组件页以延时触发模拟这一效果，可点击照片重播。
- 示例照片为 Figma AI 生成。上线前替换为摄影师授权原片，并核对系列名及英文标语。轮播图在第二页对应端的三个变体中替换，保留渐变。精选作品需同步替换默认、悬停和移动状态。
