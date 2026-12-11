<script setup lang="ts">
import { computed, ref } from 'vue'
import LangSwitch from '../components/LangSwitch.vue'
import { brand, locale, tr } from '../i18n'

type Section = 'all' | 'books' | 'exchange' | 'lost'
/** 範例刊登的文字都是 [中文, English] 成對，顯示時依目前語言挑選。 */
type Pair = [zh: string, en: string]
type SampleListing = {
  id: number
  section: Exclude<Section, 'all'>
  category: Pair
  title: Pair
  description: Pair
  location: Pair
  time: Pair
  tone: string
  coverLabel: string
  details: Pair[]
  icon: string
}

const activeSection = ref<Section>('all')
const search = ref('')
const sections = computed<{ id: Section; label: string; icon: string }[]>(() => [
  { id: 'all', label: tr('全部動態', 'All activity'), icon: '⌕' },
  { id: 'books', label: tr('漂流書櫃', 'Book Drift Shelf'), icon: '▤' },
  { id: 'exchange', label: tr('好書交換', 'Book Swap'), icon: '⇄' },
  { id: 'lost', label: tr('失物招領', 'Lost & Found'), icon: '⌑' },
])

/** 清除篩選，顯示全部（寫成函式，避免在樣板裡寫多個陳述式被自動格式化弄壞）。 */
function showAll() {
  activeSection.value = 'all'
  search.value = ''
}

const samples: SampleListing[] = [
  { id: 1, section: 'books', category: ['免費贈送', 'Free giveaway'], title: ['心理學', 'Psychology'], description: ['陪我度過好幾堂課的好書，希望下一位也能從中找到靈感。內頁乾淨，書角有一點使用痕跡。', 'A good book that got me through many classes; I hope the next reader finds inspiration in it too. Clean pages, slight wear on the corners.'], location: ['商學院一樓', 'College of Business, 1F'], time: ['12 分鐘前', '12 min ago'], tone: 'cream', coverLabel: 'THE DESIGN\nOF EVERYDAY\nTHINGS', details: [['保存良好', 'Good condition'], ['心理／輔導', 'Psychology / Counseling']], icon: '↗' },
  { id: 2, section: 'exchange', category: ['教科書交換', 'Textbook swap'], title: ['統計學｜想換經濟學原理', 'Statistics | Want to swap for Principles of Economics'], description: ['手邊有一本統計學第三版，畫線很少，想交換經濟學原理或總體經濟學。', 'I have a 3rd edition Statistics textbook with very little underlining; hoping to swap for Principles of Economics or Macroeconomics.'], location: ['圖書館前廣場', 'Library plaza'], time: ['38 分鐘前', '38 min ago'], tone: 'sage', coverLabel: '統計學\nSTATISTICS', details: [['想換：經濟學', 'Wants: Economics'], ['可面交', 'Meet in person OK']], icon: '⇄' },
  { id: 3, section: 'lost', category: ['拾獲物品', 'Found item'], title: ['拾獲｜深藍色悠遊卡', 'Found | Navy blue EasyCard'], description: ['在行政大樓旁的長椅上撿到，已交給總務處服務台，失主可以帶證件前往認領。', 'Found on a bench next to the Administration Building and handed to the General Affairs service desk; the owner can claim it with ID.'], location: ['總務處服務台', 'General Affairs service desk'], time: ['1 小時前', '1 hr ago'], tone: 'blue', coverLabel: 'FOUND\nTODAY', details: [['拾獲地點：行政大樓', 'Found at: Administration Building'], ['已送至服務台', 'Handed to service desk']], icon: '⌑' },
  { id: 4, section: 'books', category: ['免費贈送', 'Free giveaway'], title: ['小王子｜中法雙語版', 'The Little Prince | Chinese-French bilingual edition'], description: ['搬宿舍整理出來的收藏，封面有些泛黃但內容完整。想讓它繼續陪伴新的讀者。', 'A keepsake found while packing up my dorm room; the cover is a bit yellowed but the content is complete. I would like it to keep company with new readers.'], location: ['人文學院 302', 'College of Humanities, Rm 302'], time: ['2 小時前', '2 hr ago'], tone: 'pink', coverLabel: 'LE PETIT\nPRINCE', details: [['保存良好', 'Good condition'], ['文學／小說', 'Literature / Fiction']], icon: '↗' },
  { id: 5, section: 'exchange', category: ['教科書交換', 'Textbook swap'], title: ['民法總則｜徵刑法概要', 'Civil Law General Principles | Seeking Criminal Law Essentials'], description: ['民總上課用書，有少量重點筆記。希望交換一本刑法概要，版本不拘。', 'Course textbook for Civil Law General Principles with a few highlighted notes. Hoping to swap for a Criminal Law Essentials book, any edition.'], location: ['法學院一樓', 'College of Law, 1F'], time: ['昨天', 'Yesterday'], tone: 'lavender', coverLabel: '民法總則\nCIVIL LAW', details: [['想換：刑法概要', 'Wants: Criminal Law Essentials'], ['重點筆記', 'Highlighted notes']], icon: '⇄' },
  { id: 6, section: 'lost', category: ['拾獲物品', 'Found item'], title: ['黑色摺疊傘一把', 'A black folding umbrella'], description: ['下課後在共同科教室門口拾獲，傘柄有貼一張小小的黃色貼紙。', 'Found at the entrance of the general education classroom after class; there is a small yellow sticker on the handle.'], location: ['共同科教室', 'General education classroom'], time: ['昨天', 'Yesterday'], tone: 'yellow', coverLabel: 'FOUND\nUMBRELLA', details: [['拾獲地點：共同科', 'Found at: General education building'], ['黑色摺疊傘', 'Black folding umbrella']], icon: '⌑' },
]

/** 依目前語言挑出文字；切換語言時 computed 會自動重算。 */
const listings = computed(() =>
  samples.map((item) => ({
    ...item,
    category: tr(...item.category),
    title: tr(...item.title),
    description: tr(...item.description),
    location: tr(...item.location),
    time: tr(...item.time),
    details: item.details.map((d) => tr(...d)),
  })),
)

const visibleListings = computed(() => listings.value.filter((item) => {
  const matchesSection = activeSection.value === 'all' || item.section === activeSection.value
  const query = search.value.trim().toLowerCase()
  const matchesSearch = !query || `${item.title} ${item.description} ${item.category} ${item.location}`.toLowerCase().includes(query)
  return matchesSection && matchesSearch
}))
const featuredListings = computed(() => visibleListings.value.slice(0, 3))
const activeLabel = computed(() => sections.value.find((section) => section.id === activeSection.value)?.label ?? tr('全部動態', 'All activity'))
const sectionName = (section: Exclude<Section, 'all'>) =>
  section === 'books' ? tr('漂流書櫃', 'Book Drift Shelf') : section === 'exchange' ? tr('好書交換', 'Book Swap') : tr('失物招領', 'Lost & Found')
</script>

<template>
  <div class="landing">
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#home" :aria-label="tr('SoBa X NTPU 首頁', 'SoBa X NTPU home')">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span class="brand-copy"><b>{{ brand() }}</b><small>CAMPUS CIRCULAR</small></span>
      </a>
      <LangSwitch class="lang-beside-brand" />
      <nav class="top-links" :aria-label="tr('主要導覽', 'Main navigation')">
        <a href="#discover">{{ tr('探索刊登', 'Explore listings') }}</a>
        <a href="#about">{{ tr('關於計畫', 'About') }}</a>
      </nav>
      <RouterLink class="button button-dark top-action" to="/login">{{ tr('登入', 'Sign in') }}</RouterLink>
    </header>

    <main id="home">
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-dot"></span> {{ tr('北大校園共享計畫', 'Campus sharing project') }} <span class="eyebrow-line"></span> {{ tr('示範專案', 'Demo project') }}</div>
          <h1 v-if="locale === 'zh'" class="title-zh">
            <span class="title-line">讓好物繼續<em>流動</em></span>
            <span class="title-line">讓<em class="accent-warm">善意</em>在校園<span class="title-underline">循環</span></span>
          </h1>
          <h1 v-else class="title-en">
            <span class="title-line">Let good things <em>keep moving</em></span>
            <span class="title-line">let <em class="accent-warm">kindness</em> circulate on <span class="title-underline">campus</span></span>
          </h1>
          <p v-if="locale === 'zh'">一本讀完的書、一件失而復得的物品，<br />都能成為另一段故事的開始。</p>
          <p v-else>A book you have finished, an item that finds its way home —<br />each can be the start of another story.</p>
          <div class="hero-actions">
            <a href="#discover" class="button button-dark">{{ tr('開始探索', 'Start exploring') }} <span class="arrow">↘</span></a>
            <RouterLink class="button button-light" to="/login"><span class="plus-round" aria-hidden="true"></span> {{ tr('分享一件好物', 'Share something good') }}</RouterLink>
          </div>
          <div class="hero-note"><span class="note-icon">✳</span> {{ tr('分享一點點，讓校園更美好', 'Share a little, make campus a little better') }}</div>
        </div>
        <div class="hero-art" :aria-label="tr('以校園閱讀為主題的插畫', 'Illustration themed on reading on campus')">
          <div class="art-sun"></div>
          <div class="art-label">SHARE<br />A LITTLE<br />KINDNESS</div>
          <div class="art-leaf leaf-one">✳</div><div class="art-leaf leaf-two">✦</div>
          <div class="art-ground"></div>
          <div class="art-book book-back"><span v-if="locale === 'zh'">讓知識<br />繼續旅行</span><span v-else>Let knowledge<br />keep traveling</span></div>
          <div class="art-book book-front"><span>GOOD<br />THINGS<br /><i>keep</i><br />moving.</span><b>{{ brand() }}</b></div>
          <div class="art-plant"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="art-sticker"><template v-if="locale === 'zh'">讀完了<br /><b>換你接棒 ↗</b></template><template v-else>Finished reading<br /><b>your turn ↗</b></template></div>
          <div class="art-caption">A SMALL ACT, A BIGGER CIRCLE.</div>
        </div>
        <div class="hero-side-note">TAKE · SHARE · REPEAT</div>
      </section>

      <section class="stats-row" :aria-label="tr('平台介紹', 'About the platform')">
        <div class="stat-intro"><span class="stat-spark">✳</span><span v-if="locale === 'zh'">讓校園資源<br />被看見、被延續</span><span v-else>Let campus resources<br />be seen and carried on</span></div>
        <div class="stat"><b>03</b><span>{{ tr('共享服務', 'Sharing services') }}</span></div>
        <div class="stat"><b>∞</b><span>{{ tr('循環的可能', 'Ways to circulate') }}</span></div>
        <div v-if="locale === 'zh'" class="stat-message">不需要的東西，<br /><strong>可能正是某人的需要。</strong></div>
        <div v-else class="stat-message">What you no longer need<br /><strong>may be exactly what someone else needs.</strong></div>
      </section>

      <section id="discover" class="discover-section">
        <div class="section-heading">
          <div><div class="eyebrow section-eyebrow">CAMPUS COMMUNITY BOARD <span class="eyebrow-line"></span> 01 / 03</div><h2 v-if="locale === 'zh'">校園裡，正在發生<span>的事</span></h2><h2 v-else>What is happening <span>on campus</span></h2><p>{{ tr('從一本書開始，找到共享的下一站。', 'Start with a book and find the next stop in sharing.') }}</p></div>
          <a class="text-link" href="#listings">{{ tr('瀏覽全部刊登', 'Browse all listings') }} <span>↗</span></a>
        </div>

        <div class="toolbar">
          <div class="filters" role="tablist" :aria-label="tr('篩選刊登類型', 'Filter listing type')">
            <button v-for="section in sections" :key="section.id" class="filter-button" :class="{ active: activeSection === section.id }" role="tab" :aria-selected="activeSection === section.id" @click="activeSection = section.id"><span class="filter-icon">{{ section.icon }}</span>{{ section.label }}<span v-if="section.id === 'all'" class="filter-count">06</span></button>
          </div>
          <label class="search-box"><span class="search-icon">⌕</span><input v-model="search" type="search" :placeholder="tr('搜尋書名、分類或地點…', 'Search title, category or place…')" /><kbd>⌘ K</kbd></label>
        </div>

        <div id="listings" class="listing-header"><span><b>{{ activeSection === 'all' ? tr('最新刊登', 'Latest listings') : activeLabel }}</b> <i>｜</i> {{ tr(`共 ${visibleListings.length.toString().padStart(2, '0')} 則分享`, `${visibleListings.length.toString().padStart(2, '0')} shares in total`) }}</span><button class="sort-button">{{ tr('最新優先', 'Newest first') }} <span>⌄</span></button></div>
        <div class="listing-grid">
          <article v-for="item in featuredListings" :key="item.id" class="listing-card">
            <div class="card-cover" :class="`cover-${item.tone}`" :style="{ '--cover-image': 'none' }">
              <div class="cover-wash"></div><div class="cover-type">{{ item.coverLabel.split('\n').join(' / ') }}</div><span class="category-badge"><i>{{ item.section === 'books' ? '▤' : item.section === 'exchange' ? '⇄' : '⌑' }}</i>{{ item.category }}</span><button class="bookmark" :aria-label="tr('收藏刊登', 'Save listing')">♡</button>
            </div>
            <div class="card-body"><div class="card-kicker"><span>{{ sectionName(item.section) }}</span><span class="kicker-dot">·</span><span>{{ item.time }}</span></div><h3>{{ item.title }}</h3><p>{{ item.description }}</p><div class="card-tags"><span v-for="detail in item.details" :key="detail">{{ detail }}</span></div><div class="card-footer"><span class="location"><span>⌖</span>{{ item.location }}</span><button class="card-action" :aria-label="tr(`查看${item.title}`, `View ${item.title}`)">{{ item.icon }}</button></div></div>
          </article>
          <div v-if="featuredListings.length === 0" class="empty-state"><span>⌕</span><b>{{ tr('還沒有找到相關刊登', 'No matching listings yet') }}</b><p>{{ tr('試試其他關鍵字，或切換不同分類。', 'Try other keywords or switch to a different category.') }}</p></div>
        </div>
        <div class="view-more"><button class="button button-outline" @click="showAll">{{ tr('探索更多校園分享', 'Explore more campus shares') }} <span>↓</span></button></div>
      </section>

      <section id="about" class="join-banner"><div class="join-icon">✳</div><div><div class="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>{{ tr('你也有一件，想分享的好物嗎？', 'Have something good to share too?') }}</h2><p>{{ tr('讓它繼續旅行，遇見真正需要它的人。', 'Let it keep traveling and meet someone who truly needs it.') }}</p></div><RouterLink class="button button-dark" to="/login">{{ tr('加入這場循環', 'Join the circle') }} <span class="arrow">↗</span></RouterLink><span class="join-decoration">SHARE<br />THE GOOD</span></section>
      <footer><a class="brand footer-brand" href="#home"><span class="brand-mark"><span></span><span></span><span></span></span><span class="brand-copy"><b>{{ brand() }}</b><small>CAMPUS CIRCULAR</small></span></a><span class="footer-copy">{{ tr('讓好物繼續流動，讓善意在校園發生。', 'Let good things keep moving, let kindness happen on campus.') }}</span><span class="footer-copy footer-credit">MADE WITH CARE · FOR OUR CAMPUS</span></footer>
      <p class="demo-note">{{ tr('示範專案，非學校官方網站；頁面上的刊登為示範內容。', 'Demo project, not an official school website; the listings on this page are sample content.') }}</p>
    </main>
  </div>
  </div>
</template>

<style scoped>
.lang-beside-brand { margin-left: -16px; }
/* 標題固定兩行：每行一個 title-line；中文不換行（每行最多 8 個字），窄螢幕再依螢幕寬度縮小字級 */
.title-line { display: block; }
/* 標題裡的橘色強調字（優先權要比全站的 .hero h1 em 高，所以寫成 .hero h1 em.accent-warm） */
.hero h1 em.accent-warm { color: #d9822b; }
.title-zh .title-line { white-space: nowrap; }
.hero h1.title-en { font-size: 34px; letter-spacing: -0.04em; }
@media (max-width: 680px) { .hero h1.title-en { font-size: 28px; } }
@media (max-width: 480px) { .hero h1.title-zh { font-size: 9.2vw; } }
</style>
