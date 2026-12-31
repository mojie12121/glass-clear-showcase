import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import {
  GlassButton,
  GlassContextMenu,
  GlassContextMenuTrigger,
  GlassHighlight,
  GlassMenu,
  GlassMenuHeading,
  GlassMenuItem,
  GlassMenuPopup,
  GlassMenuSeparator,
  GlassMenuTrigger,
  GlassProvider,
  GlassSegmented,
  GlassSegmentedItem,
  GlassSlider,
  GlassSurface,
  GlassSwitch,
  GlassTab,
  GlassTabBar,
  GlassToolbar,
  GlassToolbarButton,
  GlassToolbarSeparator,
  GlassToolbarSpacer,
} from '@glass-hq/liquid-glass/react'
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  DownloadIcon,
  DropletIcon,
  FrameIcon,
  GalaxyIcon,
  GridIcon,
  HeartIcon,
  InfoIcon,
  LayersIcon,
  LinkIcon,
  MapPinIcon,
  MinusIcon,
  MoreIcon,
  MountainIcon,
  MouseIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ResetIcon,
  ShareIcon,
  SlidersIcon,
  SparkleIcon,
  StarIcon,
  SunIcon,
  TreeIcon,
  WaveIcon,
} from './icons'
import './App.css'

type SceneKey = 'panorama' | 'closeup' | 'reflection'
type ChapterKey = 'stars' | 'peak' | 'galaxy' | 'forest'

const SCENE_KEYS: SceneKey[] = ['panorama', 'closeup', 'reflection']

const SCENES: Record<SceneKey, { label: string; hint: string; scale: number; flipY: 1 | -1 }> = {
  panorama: {
    label: '全景',
    hint: '整幅取景：银河、雪峰与冷杉林同时入画。',
    scale: 1.04,
    flipY: 1,
  },
  closeup: {
    label: '近景',
    hint: '推近到主峰与银河交界处，放大看 clear 玻璃边缘的折射。',
    scale: 1.8,
    flipY: 1,
  },
  reflection: {
    label: '倒影',
    hint: '把画面上下翻转，雪峰垂进星空，像隔着一层冰面。',
    scale: 1.36,
    flipY: -1,
  },
}

const CHAPTERS: {
  key: ChapterKey
  label: string
  short: string
  detail: string
  position: string
  zoom: number
  icon: ReactNode
}[] = [
  {
    key: 'stars',
    label: '星空',
    short: '深蓝天幕与细碎星点',
    detail: '深蓝天幕与细碎星点，最适合观察 clear 玻璃边缘的亮线与折射。',
    position: '50% 12%',
    zoom: 1.1,
    icon: <StarIcon />,
  },
  {
    key: 'peak',
    label: '雪山',
    short: '被夜色染蓝的雪线',
    detail: '被夜色染蓝的雪线，明暗交界处是折射最明显的地方。',
    position: '50% 48%',
    zoom: 1.12,
    icon: <MountainIcon />,
  },
  {
    key: 'galaxy',
    label: '银河',
    short: '紫蓝过渡的银河核心',
    detail: '紫蓝过渡的银河核心，隔着 clear 玻璃像嵌进一块冰。',
    position: '34% 30%',
    zoom: 1.18,
    icon: <GalaxyIcon />,
  },
  {
    key: 'forest',
    label: '森林',
    short: '前景的冷杉林',
    detail: '前景的冷杉林颜色最深，正好衬出玻璃边缘的高光。',
    position: '50% 88%',
    zoom: 1.22,
    icon: <TreeIcon />,
  },
]

const PALETTE = ['#071229', '#132a5e', '#274fae', '#5a8cf0', '#a9c9ff', '#e6f0ff']

// Public assets are served from the root in dev and from the repo path on GitHub Pages.
const BASE_URL = import.meta.env.BASE_URL

// The smallest zoom still keeps scale >= 1 on every scene and chapter, so the image always covers the viewport.
const MIN_ZOOM = 0.9
const MAX_ZOOM = 1.8

function SectionHead({ index, title, desc }: { index: string; title: string; desc: string }) {
  return (
    <header className="section-head">
      <span className="section-index">{index}</span>
      <div>
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>
    </header>
  )
}

export default function App() {
  const [sceneKey, setSceneKey] = useState<SceneKey>('panorama')
  const [chapterKey, setChapterKey] = useState<ChapterKey>('stars')
  const [zoom, setZoom] = useState(1)
  const [brightness, setBrightness] = useState(100)
  const [saturation, setSaturation] = useState(100)
  const [showInfo, setShowInfo] = useState(true)
  const [drift, setDrift] = useState(false)
  const [liked, setLiked] = useState(false)
  const [hlTarget, setHlTarget] = useState<HTMLElement | null>(null)
  const [lastAction, setLastAction] = useState('等待操作')
  const [toast, setToast] = useState<string | null>(null)

  const toastTimer = useRef<number | undefined>(undefined)

  const announce = useCallback((message: string) => {
    setLastAction(message)
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  // Sections fade in the first time they enter the viewport.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (typeof IntersectionObserver === 'undefined') {
      sections.forEach((el) => el.classList.add('is-visible'))
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    )
    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const scene = SCENES[sceneKey]
  const chapter = CHAPTERS.find((item) => item.key === chapterKey) ?? CHAPTERS[0]
  const scale = Math.max(1.03, scene.scale * chapter.zoom * zoom)
  const scaleLabel = scale.toFixed(2)

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const pickScene = (next: SceneKey) => {
    setSceneKey(next)
    announce(`取景切换为「${SCENES[next].label}」`)
  }

  const cycleScene = () => {
    const next = SCENE_KEYS[(SCENE_KEYS.indexOf(sceneKey) + 1) % SCENE_KEYS.length]
    pickScene(next)
  }

  const pickChapter = (next: ChapterKey) => {
    setChapterKey(next)
    const found = CHAPTERS.find((item) => item.key === next)
    announce(`章节切换为「${found?.label ?? next}」`)
  }

  const handleShowInfo = (next: boolean) => {
    setShowInfo(next)
    announce(next ? '信息卡片已显示' : '信息卡片已隐藏')
  }

  const handleDrift = (next: boolean) => {
    setDrift(next)
    announce(next ? '慢速漂移已开启' : '慢速漂移已暂停')
  }

  const toggleLiked = () => {
    const next = !liked
    setLiked(next)
    announce(next ? '已收藏这张画面' : '已取消收藏')
  }

  const stepZoom = (delta: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((zoom + delta) * 10) / 10))
    if (next === zoom) return
    setZoom(next)
    announce(next > zoom ? `放大取景 · ${next.toFixed(1)}×` : `缩小取景 · ${next.toFixed(1)}×`)
  }

  const resetView = () => {
    setSceneKey('panorama')
    setChapterKey('stars')
    setZoom(1)
    setBrightness(100)
    setSaturation(100)
    setDrift(false)
    setShowInfo(true)
    announce('已重置画面与调色')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      announce('链接已复制到剪贴板')
    } catch {
      announce('复制失败，请手动复制地址栏链接')
    }
  }

  const share = async () => {
    const payload = {
      title: 'BLUEFRAME · 把一片蓝，装进玻璃里',
      text: '一块 clear 玻璃，一片蓝色夜景',
      url: window.location.href,
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(payload)
        announce('分享成功')
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          announce('已取消分享')
          return
        }
        // System share can be unavailable in embedded or automated browsers; fall back to the clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(payload.url)
      announce('链接已复制到剪贴板')
    } catch {
      announce('分享未完成，请手动复制地址栏链接')
    }
  }

  const handleHighlightMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-hl-row]')
    setHlTarget(row ?? null)
  }

  const sceneStyle: CSSProperties = {
    objectPosition: chapter.position,
    transform: `scale(${scale.toFixed(3)}) scaleY(${scene.flipY})`,
    filter: `brightness(${brightness}%) saturate(${saturation}%)`,
  }

  return (
    <GlassProvider material="clear" appearance="dark">
      <div className={`scene${drift ? ' is-drifting' : ''}`} aria-hidden="true">
        <div className="scene-drift">
          <img className="scene-img" src={`${BASE_URL}blue-landscape.jpg`} alt="" draggable={false} style={sceneStyle} />
        </div>
        <div className="scene-vignette" />
      </div>

      <header className="topbar">
        <GlassToolbar className="topbar-bar" material="clear" aria-label="主导航">
          <a
            className="brand"
            href="#top"
            aria-label="BLUEFRAME 回到顶部"
            onClick={(event) => {
              event.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">BLUEFRAME</span>
          </a>
          <GlassToolbarSpacer />
          <GlassToolbarButton className="nav-btn" aria-label="画面切换" onClick={() => goTo('scenes')}>
            <FrameIcon size={16} />
            <span className="nav-label">画面</span>
          </GlassToolbarButton>
          <GlassToolbarButton className="nav-btn" aria-label="玻璃材质" onClick={() => goTo('materials')}>
            <LayersIcon size={16} />
            <span className="nav-label">材质</span>
          </GlassToolbarButton>
          <GlassToolbarButton className="nav-btn" aria-label="控制面板" onClick={() => goTo('controls')}>
            <SlidersIcon size={16} />
            <span className="nav-label">控制</span>
          </GlassToolbarButton>
          <GlassToolbarButton className="nav-btn" aria-label="工具栏与标签栏" onClick={() => goTo('components')}>
            <GridIcon size={16} />
            <span className="nav-label">组件</span>
          </GlassToolbarButton>
          <GlassToolbarSeparator />
          <GlassToolbarButton
            aria-label={liked ? '取消收藏' : '收藏'}
            aria-pressed={liked}
            title="收藏"
            onClick={toggleLiked}
          >
            <HeartIcon filled={liked} className={liked ? 'heart-on' : undefined} />
          </GlassToolbarButton>
          <GlassMenu>
            <GlassMenuTrigger render={<GlassToolbarButton />} aria-label="打开菜单">
              <MoreIcon />
            </GlassMenuTrigger>
            <GlassMenuPopup>
              <GlassMenuHeading>页面导航</GlassMenuHeading>
              <GlassMenuItem icon={<FrameIcon />} onSelect={() => goTo('scenes')}>
                画面切换
              </GlassMenuItem>
              <GlassMenuItem icon={<LayersIcon />} onSelect={() => goTo('materials')}>
                玻璃材质
              </GlassMenuItem>
              <GlassMenuItem icon={<SlidersIcon />} onSelect={() => goTo('controls')}>
                控制面板
              </GlassMenuItem>
              <GlassMenuItem icon={<GridIcon />} onSelect={() => goTo('components')}>
                工具栏与标签栏
              </GlassMenuItem>
              <GlassMenuSeparator />
              <GlassMenuItem icon={<InfoIcon />} checked={showInfo} onSelect={() => handleShowInfo(!showInfo)}>
                显示信息浮层
              </GlassMenuItem>
              <GlassMenuItem icon={<WaveIcon />} checked={drift} onSelect={() => handleDrift(!drift)}>
                慢速漂移
              </GlassMenuItem>
              <GlassMenuSeparator />
              <GlassMenuItem icon={<ResetIcon />} onSelect={resetView}>
                重置画面
              </GlassMenuItem>
            </GlassMenuPopup>
          </GlassMenu>
        </GlassToolbar>
      </header>

      <main className="page" id="top">
        <section className={`hero${showInfo ? '' : ' no-info'}`}>
          <div className="hero-copy">
            <span className="eyebrow">
              <StarIcon size={14} /> CLEAR GLASS · 蓝色夜景展示
            </span>
            <h1>
              把一片蓝，
              <br />
              装进<span className="hero-em">玻璃</span>里
            </h1>
            <p className="hero-sub">
              整页铺一张固定的蓝色夜景，控件全是 <code>clear</code> 玻璃：不磨砂，只折射。
              切换取景、调亮调暗、拖一拖按钮，看星河在玻璃下流动。
            </p>
            <div className="hero-actions">
              <GlassButton className="cta" material="clear" onClick={() => goTo('scenes')}>
                <span>开始漫游</span>
                <ArrowDownIcon size={17} />
              </GlassButton>
              <GlassButton className="cta" material="clear" onClick={cycleScene}>
                <SparkleIcon size={17} />
                <span>换一片取景</span>
              </GlassButton>
            </div>
            <div className="hero-stats" aria-label="页面要点">
              <span>
                <i aria-hidden="true" /> 2400 × 1601 夜景原图
              </span>
              <span>
                <i aria-hidden="true" /> 全站 clear · dark
              </span>
              <span>
                <i aria-hidden="true" /> WebGL2 实时折射
              </span>
            </div>
          </div>

          {showInfo && (
            <GlassSurface className="info-card" material="clear" tint="rgba(4, 12, 34, 0.3)" radius={32}>
              <div className="info-head">
                <span className="info-pin">
                  <MapPinIcon size={19} />
                </span>
                <div>
                  <strong>蓝夜 · 银河雪山</strong>
                  <span className="sub">欧洲高山 · 雪夜 · 银河拱桥</span>
                </div>
              </div>
              <dl className="info-grid">
                <div>
                  <dt>分辨率</dt>
                  <dd>2400 × 1601</dd>
                </div>
                <div>
                  <dt>画面比例</dt>
                  <dd>3 : 2</dd>
                </div>
                <div>
                  <dt>当前取景</dt>
                  <dd>
                    {scene.label} · {chapter.label}
                  </dd>
                </div>
                <div>
                  <dt>玻璃材质</dt>
                  <dd>clear · dark</dd>
                </div>
              </dl>
              <div className="palette">
                <span className="palette-title">蓝色调色板 · 取自主色调</span>
                <div className="swatches">
                  {PALETTE.map((color) => (
                    <span className="swatch" key={color}>
                      <span className="swatch-dot" style={{ background: color }} />
                      <code>{color}</code>
                    </span>
                  ))}
                </div>
              </div>
            </GlassSurface>
          )}
        </section>

        <section className="section" id="scenes" data-reveal>
          <SectionHead
            index="01"
            title="画面切换"
            desc="分段控件本身也是 clear 玻璃：切换取景时，玻璃下的画面同步换焦，折射跟着实时变化。"
          />
          <div className="scene-showcase">
            <GlassSegmented<SceneKey>
              glass
              value={sceneKey}
              onValueChange={pickScene}
              aria-label="画面取景"
            >
              {SCENE_KEYS.map((key) => (
                <GlassSegmentedItem key={key} value={key}>
                  {SCENES[key].label}
                </GlassSegmentedItem>
              ))}
            </GlassSegmented>
            <div className="scene-caption">
              <span className="scene-badge">当前取景 · {scene.label}</span>
              <p>{scene.hint}</p>
              <span className="scene-scale">缩放 {scaleLabel}×</span>
            </div>
          </div>
        </section>

        <section className="section" id="materials" data-reveal>
          <SectionHead
            index="02"
            title="玻璃材质"
            desc="同一片 clear 材质，换圆角、叠一层很轻的深色 tint、或打开 interactive，手感各不相同。"
          />
          <div className="material-grid">
            <GlassSurface className="mat-card" material="clear" radius={28}>
              <span className="mat-kicker">clear · radius 28</span>
              <div>
                <strong>纯 clear</strong>
                <small>只折射，不上色，边缘留下一道亮线</small>
              </div>
            </GlassSurface>
            <GlassSurface className="mat-card" material="clear" radius={48}>
              <span className="mat-kicker">clear · radius 48</span>
              <div>
                <strong>大圆角</strong>
                <small>更宽的曲面，把背景折得更柔和</small>
              </div>
            </GlassSurface>
            <GlassSurface className="mat-card" material="clear" radius={28} tint="rgba(6, 22, 60, 0.38)">
              <span className="mat-kicker">clear + tint 38%</span>
              <div>
                <strong>轻染蓝调</strong>
                <small>仍是 clear，只压暗一点让文字更稳</small>
              </div>
            </GlassSurface>
            <GlassSurface className="mat-card mat-interactive" material="clear" radius={28} interactive>
              <span className="mat-kicker">clear · interactive</span>
              <div>
                <strong>按住 / 拖一拖</strong>
                <small>按下会鼓起，拉动会朝手势倾斜</small>
              </div>
            </GlassSurface>
          </div>
        </section>

        <section className="section" id="controls" data-reveal>
          <SectionHead
            index="03"
            title="控制面板"
            desc="滑块直接驱动背景图的亮度与饱和度，开关控制信息卡片与慢速漂移，全部实时生效。"
          />
          <GlassSurface className="control-panel" material="clear" tint="rgba(3, 11, 30, 0.32)" radius={32}>
            <div className="control-col">
              <div className="control-row control-row-slider">
                <span className="control-icon">
                  <SunIcon />
                </span>
                <div className="control-label">
                  <strong>背景亮度</strong>
                  <small>拖动滑块，观察玻璃下的图像明暗</small>
                </div>
                <div className="control-slider-wrap">
                  <GlassSlider
                    className="control-slider"
                    value={brightness}
                    onValueChange={setBrightness}
                    onValueCommitted={(value) => announce(`背景亮度 ${value}%`)}
                    min={50}
                    max={150}
                    step={5}
                    tint="#4ea8ff"
                    aria-label="背景亮度"
                  />
                  <span className="control-value">{brightness}%</span>
                </div>
              </div>
              <div className="control-row control-row-slider">
                <span className="control-icon">
                  <DropletIcon />
                </span>
                <div className="control-label">
                  <strong>背景饱和度</strong>
                  <small>从冷灰一路拉到浓郁的蓝</small>
                </div>
                <div className="control-slider-wrap">
                  <GlassSlider
                    className="control-slider"
                    value={saturation}
                    onValueChange={setSaturation}
                    onValueCommitted={(value) => announce(`背景饱和度 ${value}%`)}
                    min={20}
                    max={200}
                    step={5}
                    tint="#8b9cff"
                    aria-label="背景饱和度"
                  />
                  <span className="control-value">{saturation}%</span>
                </div>
              </div>
            </div>

            <div className="control-col control-col-side">
              <div className="control-row control-row-switch">
                <span className="control-icon">
                  <InfoIcon />
                </span>
                <div className="control-label">
                  <strong>显示信息</strong>
                  <small>首屏信息卡与面板底部的实时信息</small>
                </div>
                <GlassSwitch
                  checked={showInfo}
                  onCheckedChange={handleShowInfo}
                  tint="#3b9bff"
                  aria-label="显示信息"
                  name="show-info"
                />
              </div>
              <div className="control-row control-row-switch">
                <span className="control-icon">
                  <WaveIcon />
                </span>
                <div className="control-label">
                  <strong>慢速漂移</strong>
                  <small>背景缓缓推近再退回，玻璃持续折射</small>
                </div>
                <GlassSwitch
                  checked={drift}
                  onCheckedChange={handleDrift}
                  tint="#3b9bff"
                  aria-label="慢速漂移"
                  name="drift"
                />
              </div>
              <div className="control-actions">
                <GlassButton material="clear" onClick={resetView}>
                  <ResetIcon size={17} />
                  <span>重置画面</span>
                </GlassButton>
                <span className="control-status">
                  调色 {brightness}% · {saturation}%
                </span>
              </div>
            </div>

            {showInfo && (
              <div className="control-info" aria-live="polite">
                <span className="control-info-tag">实时信息</span>
                <span className="control-info-item">
                  <em>取景</em>
                  <b>
                    {scene.label} · {chapter.label}
                  </b>
                </span>
                <span className="control-info-item">
                  <em>缩放</em>
                  <b>{scaleLabel}×</b>
                </span>
                <span className="control-info-item">
                  <em>调色</em>
                  <b>
                    {brightness}% / {saturation}%
                  </b>
                </span>
                <span className="control-info-item">
                  <em>状态</em>
                  <b>
                    漂移{drift ? '中' : '关'} · {liked ? '已收藏' : '未收藏'}
                  </b>
                </span>
              </div>
            )}
          </GlassSurface>
        </section>

        <section className="section" id="components" data-reveal>
          <SectionHead
            index="04"
            title="工具栏与标签栏"
            desc="clear 玻璃工具栏与标签栏浮在夜景上：按钮、分隔、菜单与标签切换都保留真实控件的反馈。"
          />

          <div className="toolbar-demo">
            <GlassToolbar className="demo-toolbar" material="clear" aria-label="取景工具">
              <GlassToolbarButton
                aria-label="缩小取景"
                title="缩小取景"
                disabled={zoom <= MIN_ZOOM}
                onClick={() => stepZoom(-0.1)}
              >
                <MinusIcon />
              </GlassToolbarButton>
              <GlassToolbarButton
                aria-label="放大取景"
                title="放大取景"
                disabled={zoom >= MAX_ZOOM}
                onClick={() => stepZoom(0.1)}
              >
                <PlusIcon />
              </GlassToolbarButton>
              <GlassToolbarButton
                aria-label={drift ? '暂停慢速漂移' : '开始慢速漂移'}
                aria-pressed={drift}
                title={drift ? '暂停慢速漂移' : '开始慢速漂移'}
                onClick={() => handleDrift(!drift)}
              >
                {drift ? <PauseIcon /> : <PlayIcon />}
              </GlassToolbarButton>
              <GlassToolbarSeparator />
              <GlassToolbarButton
                aria-label={liked ? '取消收藏' : '收藏'}
                aria-pressed={liked}
                title="收藏"
                onClick={toggleLiked}
              >
                <HeartIcon filled={liked} className={liked ? 'heart-on' : undefined} />
              </GlassToolbarButton>
              <GlassToolbarButton
                aria-label="显示或隐藏信息"
                aria-pressed={showInfo}
                title="信息浮层"
                onClick={() => handleShowInfo(!showInfo)}
              >
                <InfoIcon />
              </GlassToolbarButton>
              <GlassToolbarSpacer />
              <GlassMenu>
                <GlassMenuTrigger render={<GlassToolbarButton />} aria-label="取景菜单">
                  <MoreIcon />
                </GlassMenuTrigger>
                <GlassMenuPopup>
                  <GlassMenuHeading>取景</GlassMenuHeading>
                  {SCENE_KEYS.map((key) => (
                    <GlassMenuItem key={key} checked={sceneKey === key} onSelect={() => pickScene(key)}>
                      {SCENES[key].label}
                    </GlassMenuItem>
                  ))}
                  <GlassMenuSeparator />
                  <GlassMenuItem icon={<ResetIcon />} onSelect={resetView}>
                    重置画面
                  </GlassMenuItem>
                  <GlassMenuItem icon={<ShareIcon />} onSelect={share}>
                    分享这一页
                  </GlassMenuItem>
                </GlassMenuPopup>
              </GlassMenu>
            </GlassToolbar>
            <p className="last-action" aria-live="polite">
              最近操作：{lastAction}
            </p>
          </div>

          <div className="tabs-demo">
            <GlassTabBar<ChapterKey>
              className="chapter-tabs"
              material="clear"
              value={chapterKey}
              onValueChange={pickChapter}
              onReselect={() => goTo('components')}
              aria-label="画面章节"
            >
              {CHAPTERS.map((item) => (
                <GlassTab key={item.key} value={item.key} icon={item.icon} label={item.label} />
              ))}
            </GlassTabBar>
            <p className="chapter-caption">
              <b>{chapter.label}</b>
              <span>{chapter.detail}</span>
            </p>
          </div>

          <div className="subhead">
            <h3>高亮与右键菜单</h3>
            <span>GlassHighlight · GlassContextMenu</span>
          </div>
          <div className="menu-grid">
            <GlassSurface className="hl-surface" material="clear" tint="rgba(3, 11, 30, 0.28)" radius={28}>
              <span className="hl-title">章节 · 指向任意一行，点击即可切换</span>
              <div className="hl-list" onPointerMove={handleHighlightMove} onPointerLeave={() => setHlTarget(null)}>
                <GlassHighlight target={hlTarget} />
                {CHAPTERS.map((item) => (
                  <button
                    type="button"
                    className="hl-row"
                    data-hl-row
                    key={item.key}
                    aria-current={item.key === chapterKey ? 'true' : undefined}
                    onClick={() => pickChapter(item.key)}
                  >
                    <span className="hl-icon">{item.icon}</span>
                    <span className="hl-text">
                      <strong>{item.label}</strong>
                      <small>{item.short}</small>
                    </span>
                    <ArrowRightIcon size={16} />
                  </button>
                ))}
              </div>
            </GlassSurface>

            <GlassContextMenu>
              <GlassContextMenuTrigger className="context-zone">
                <span className="context-icon">
                  <MouseIcon size={22} />
                </span>
                <strong>右键或长按这里</strong>
                <small>打开 clear 玻璃的右键菜单：收藏、复制链接、重置画面</small>
              </GlassContextMenuTrigger>
              <GlassMenuPopup>
                <GlassMenuItem icon={<HeartIcon />} checked={liked} onSelect={toggleLiked}>
                  {liked ? '取消收藏' : '收藏这张画面'}
                </GlassMenuItem>
                <GlassMenuItem icon={<LinkIcon />} onSelect={copyLink}>
                  复制页面链接
                </GlassMenuItem>
                <GlassMenuItem icon={<InfoIcon />} checked={showInfo} onSelect={() => handleShowInfo(!showInfo)}>
                  显示信息浮层
                </GlassMenuItem>
                <GlassMenuSeparator />
                <GlassMenuItem icon={<ResetIcon />} destructive onSelect={resetView}>
                  重置画面
                </GlassMenuItem>
              </GlassMenuPopup>
            </GlassContextMenu>
          </div>
        </section>
      </main>

      <nav className="dock" aria-label="快捷工具">
        <GlassToolbar className="dock-bar" material="clear" aria-label="快捷操作">
          <GlassToolbarButton
            className="dock-btn"
            aria-label={liked ? '取消收藏' : '收藏'}
            aria-pressed={liked}
            title="收藏"
            onClick={toggleLiked}
          >
            <HeartIcon filled={liked} className={liked ? 'heart-on' : undefined} />
          </GlassToolbarButton>
          <GlassToolbarButton
            className="dock-btn"
            render={<a href={`${BASE_URL}blue-landscape.jpg`} download="blue-landscape.jpg" />}
            aria-label="下载背景原图"
            title="下载原图"
          >
            <DownloadIcon />
          </GlassToolbarButton>
          <GlassToolbarButton
            className="dock-btn"
            aria-label="显示或隐藏信息"
            aria-pressed={showInfo}
            title="信息浮层"
            onClick={() => handleShowInfo(!showInfo)}
          >
            <InfoIcon />
          </GlassToolbarButton>
          <GlassToolbarButton className="dock-btn" aria-label="分享" title="分享" onClick={share}>
            <ShareIcon />
          </GlassToolbarButton>
          <GlassToolbarSeparator />
          <GlassToolbarButton
            className="dock-btn"
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUpIcon />
          </GlassToolbarButton>
        </GlassToolbar>
      </nav>

      <footer className="footer">
        <p>
          背景照片来自 Unsplash · 摄影 Denis Degioanni（photo-1519681393784-d120267933ba），以 2400 × 1601
          本地加载，避免外部图片的 CORS 限制。
        </p>
        <p>
          玻璃材质与控件由 <code>@glass-hq/liquid-glass</code> 提供 · <code>material="clear"</code> ·{' '}
          <code>appearance="dark"</code>
        </p>
      </footer>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </GlassProvider>
  )
}
