// ==================== 全局状态 ====================
let allBookmarks = [];
let allItems = [];
let itemsByParentId = new Map();
let foldersById = new Map();
let itemsById = new Map();
let selectedIndex = -1;
let commandOptions = [];
let commandBusy = false;
let currentFolderId = null;
let searchTimeout = null;
let isSearchComposing = false;
let bookmarkRefreshTimeout = null;
let toastTimeout = null;
let settingsPanelAnimation = null;
let settingsDrawerAnimation = null;
let settingsAnimationGeneration = 0;
let historySelectedIndex = -1;
let recentBookmarks = [];
let searchHistory = [];
let webSearchHistory = { google: [], baidu: [] };
let usageStats = {};
let lastFocusedElement = null;
let confirmLastFocusedElement = null;
let confirmResolver = null;
let activeActionBookmark = null;
let actionMenuLastFocusedElement = null;
let editingBookmarkId = null;
let bookmarkEditorReturnFocus = null;
let shortcutHelpLastFocusedElement = null;
const storageAdapter = window.BookmarkStorageCore.createStorageAdapter(chrome);
const { commands, getCommandSuggestions } = window.BookmarkCommandCore;
const { createBookmarkIndex, getDescendantItems, isPublicFaviconUrl } = window.BookmarkDataCore;
const { trapFocus } = window.BookmarkDialogCore;
let pinnedBookmarkIds = [];
let searchScope = 'folder';
let navigationStack = [];
let bookmarkLoadGeneration = 0;
let bookmarkViewGeneration = 0;
let bookmarkLoadFailed = false;
let storageReady = false;
let pinWriteBusy = false;
const faviconUrlCache = new Map();
const failedFaviconDomains = new Set();
const displayUrlCache = new Map();
const MAX_RENDERED_RESULTS = 300;
const MAX_FAVICON_CACHE = 512;
const MAX_DISPLAY_URL_CACHE = 2048;
let visibleResultLimit = MAX_RENDERED_RESULTS;
const allowedBookmarkProtocols = new Set([
  'http:',
  'https:',
  'ftp:',
  'file:',
  'mailto:',
  'chrome:',
  'chrome-extension:'
]);
let settings = {
  themeMode: 'system',
  colorTheme: 'classic',
  showFavicon: true,
  fuzzySearch: false,
  searchMode: 'bookmark',
  recentExpanded: false,
  pinnedExpanded: false
};

const systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const {
  parseSearchQuery,
  prepareSearchItem,
  searchAndRank,
  getMatchDetails,
  normalizeSearchMode,
  getWebSearchEngine,
  buildWebSearchUrl
} = window.BookmarkSearchCore;
const { getShortcutIntent, getSearchModeByShortcut } = window.BookmarkKeyboardCore;

// ==================== DOM 元素引用 ====================
const searchInput = document.getElementById('searchInput');
const searchShortcut = document.getElementById('searchShortcut');
const searchModeButton = document.getElementById('searchModeButton');
const searchModeBadge = document.getElementById('searchModeBadge');
const searchModeBookmarkIcon = document.getElementById('searchModeBookmarkIcon');
const searchModeLabel = document.getElementById('searchModeLabel');
const searchModeMenu = document.getElementById('searchModeMenu');
const searchModeOptions = [...searchModeMenu.querySelectorAll('[data-search-mode]')];
const clearSearchButton = document.getElementById('clearSearchButton');
const searchHistoryEl = document.getElementById('searchHistory');
const breadcrumb = document.getElementById('breadcrumb');
const webContextLabel = document.getElementById('webContextLabel');
const resultCount = document.getElementById('resultCount');
const contentArea = document.getElementById('contentArea');
const recentSection = document.getElementById('recentSection');
const recentBookmarksEl = document.getElementById('recentBookmarks');
const recentCount = document.getElementById('recentCount');
const loadingState = document.getElementById('loadingState');
const resultsSection = document.getElementById('resultsSection');
const resultsTitle = document.getElementById('resultsTitle');
const resultsMeta = document.getElementById('resultsMeta');
const resultsContainer = document.getElementById('results');
const resultsMore = document.getElementById('resultsMore');
const emptyState = document.getElementById('emptyState');
const emptyStateIcon = document.getElementById('emptyStateIcon');
const webEmptyBadge = document.getElementById('webEmptyBadge');
const webEmptyShortcut = document.getElementById('webEmptyShortcut');
const errorToast = document.getElementById('errorToast');
const settingsButton = document.getElementById('settingsButton');
const settingsPanel = document.getElementById('settingsPanel');
const settingsContent = settingsPanel.querySelector('.settings-content');
const closeSettings = document.getElementById('closeSettings');
const themeModeInputs = document.querySelectorAll('input[name="themeMode"]');
const colorThemeInputs = document.querySelectorAll('input[name="colorTheme"]');
const showFaviconToggle = document.getElementById('showFaviconToggle');
const fuzzySearchToggle = document.getElementById('fuzzySearchToggle');
const clearHistoryButton = document.getElementById('clearHistoryButton');
const confirmDialog = document.getElementById('confirmDialog');
const confirmTitle = document.getElementById('confirmTitle');
const confirmMessage = document.getElementById('confirmMessage');
const confirmCancelButton = document.getElementById('confirmCancelButton');
const confirmActionButton = document.getElementById('confirmActionButton');
const bookmarkActions = document.getElementById('bookmarkActions');
const bookmarkActionsTitle = document.getElementById('bookmarkActionsTitle');
const bookmarkEditor = document.getElementById('bookmarkEditor');
const bookmarkEditorForm = document.getElementById('bookmarkEditorForm');
const closeBookmarkEditor = document.getElementById('closeBookmarkEditor');
const cancelBookmarkEditor = document.getElementById('cancelBookmarkEditor');
const saveBookmarkEditor = document.getElementById('saveBookmarkEditor');
const bookmarkTitleInput = document.getElementById('bookmarkTitleInput');
const bookmarkUrlInput = document.getElementById('bookmarkUrlInput');
const bookmarkEditorError = document.getElementById('bookmarkEditorError');
const backgroundShortcutLabels = document.querySelectorAll('[data-background-shortcut]');
const primaryShortcutLabels = document.querySelectorAll('[data-primary-shortcut]');
const shortcutHelpButton = document.getElementById('shortcutHelpButton');
const shortcutHelp = document.getElementById('shortcutHelp');
const closeShortcutHelp = document.getElementById('closeShortcutHelp');
const enterActionLabel = document.getElementById('enterActionLabel');
const resultNavigationHint = document.getElementById('resultNavigationHint');
const parentFolderHint = document.getElementById('parentFolderHint');
const webBackgroundHint = document.getElementById('webBackgroundHint');
const searchScopeButton = document.getElementById('searchScopeButton');
const toggleRecentButton = document.getElementById('toggleRecentButton');
const pinnedSection = document.getElementById('pinnedSection');
const pinnedBookmarksEl = document.getElementById('pinnedBookmarks');
const togglePinnedButton = document.getElementById('togglePinnedButton');
const emptyTitle = document.getElementById('emptyTitle');
const emptyMessage = document.getElementById('emptyMessage');
const emptyClearButton = document.getElementById('emptyClearButton');
const emptyScopeButton = document.getElementById('emptyScopeButton');
const emptyFuzzyButton = document.getElementById('emptyFuzzyButton');
const loadErrorState = document.getElementById('loadErrorState');
const loadErrorMessage = document.getElementById('loadErrorMessage');
const retryLoadButton = document.getElementById('retryLoadButton');
const shortcutHelpBody = document.getElementById('shortcutHelpBody');
const pinActionLabel = document.getElementById('pinActionLabel');

function isWebSearchMode() {
  return settings.searchMode !== 'bookmark';
}

function getCurrentSearchHistory() {
  return isWebSearchMode() ? webSearchHistory[settings.searchMode] : searchHistory;
}

function engineIcon(engine) {
  const logos = {
    google: '<svg class="engine-logo" viewBox="0 0 120 120" aria-hidden="true"><path fill="#4285F4" d="M117.6 61.36c0-4.25-.38-8.34-1.09-12.27H60v23.21h32.29c-1.39 7.5-5.62 13.85-11.97 18.11v15.05h19.39c11.34-10.44 17.89-25.82 17.89-44.1Z"/><path fill="#34A853" d="M60 120c16.2 0 29.78-5.37 39.71-14.54l-19.39-15.05c-5.37 3.6-12.25 5.73-20.32 5.73-15.63 0-28.85-10.55-33.57-24.74H6.38v15.55C16.25 106.55 36.55 120 60 120Z"/><path fill="#FBBC05" d="M26.43 71.4A36.6 36.6 0 0 1 24.55 60c0-3.96.68-7.8 1.88-11.4V33.05H6.38A60.3 60.3 0 0 0 0 60c0 9.68 2.32 18.85 6.38 26.95l20.05-15.55Z"/><path fill="#EA4335" d="M60 23.86c8.81 0 16.72 3.03 22.94 8.97l17.21-17.21C89.75 5.95 76.17 0 60 0 36.55 0 16.25 13.45 6.38 33.05l20.05 15.55C31.15 34.42 44.37 23.86 60 23.86Z"/></svg>',
    baidu: '<svg class="engine-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#2932E1" d="M9.154 0C7.71 0 6.54 1.658 6.54 3.707c0 2.051 1.171 3.71 2.615 3.71 1.446 0 2.614-1.659 2.614-3.71C11.768 1.658 10.6 0 9.154 0zm7.025.594C14.86.58 13.347 2.589 13.2 3.927c-.187 1.745.25 3.487 2.179 3.735 1.933.25 3.175-1.806 3.422-3.364.252-1.555-.995-3.364-2.362-3.674a1.218 1.218 0 0 0-.261-.03zM3.582 5.535a2.811 2.811 0 0 0-.156.008c-2.118.19-2.428 3.24-2.428 3.24-.287 1.41.686 4.425 3.297 3.864 2.617-.561 2.262-3.68 2.183-4.362-.125-1.018-1.292-2.773-2.896-2.75zm16.534 1.753c-2.308 0-2.617 2.119-2.617 3.616 0 1.43.121 3.425 2.988 3.362 2.867-.063 2.553-3.238 2.553-3.988 0-.745-.62-2.99-2.924-2.99zm-8.264 2.478c-1.424.014-2.708.925-3.323 1.947-1.118 1.868-2.863 3.05-3.112 3.363-.25.309-3.61 2.116-2.864 5.42.746 3.301 3.365 3.237 3.365 3.237s1.93.19 4.171-.31c2.24-.495 4.17.123 4.17.123s5.233 1.748 6.665-1.616c1.43-3.364-.808-5.109-.808-5.109s-2.99-2.306-4.736-4.798c-1.072-1.665-2.348-2.268-3.528-2.257zm-2.234 3.84l1.542.024v8.197H7.758c-1.47-.291-2.055-1.292-2.13-1.462-.072-.173-.488-.976-.268-2.343.635-2.049 2.447-2.196 2.447-2.196h1.81zm3.964 2.39v3.881c.096.413.612.488.612.488h1.614v-4.343h1.689v5.782h-3.915c-1.517-.39-1.59-1.465-1.59-1.465v-4.317zm-5.458 1.147c-.66.197-.978.708-1.05.928-.076.22-.247.78-.1 1.269.294 1.095 1.248 1.144 1.248 1.144h1.37v-3.34z"/></svg>'
  };
  return logos[engine] || '';
}

function syncSearchModeUI() {
  const engine = getWebSearchEngine(settings.searchMode);
  const isWeb = Boolean(engine);
  searchModeBadge.hidden = !isWeb;
  searchModeBookmarkIcon.toggleAttribute('hidden', isWeb);
  searchModeBadge.innerHTML = engine ? engineIcon(settings.searchMode) : '';
  searchModeLabel.textContent = engine?.label || '书签';
  searchModeButton.setAttribute('aria-label', `切换搜索模式，当前${engine?.label || '书签'}搜索`);
  searchInput.placeholder = engine ? '输入关键词，按 Enter 搜索' : '搜索书签，输入 / 使用命令';
  searchInput.setAttribute('aria-label', engine ? `使用 ${engine.label} 搜索` : '搜索书签');
  webContextLabel.hidden = !isWeb;
  breadcrumb.hidden = isWeb;
  resultNavigationHint.hidden = isWeb;
  parentFolderHint.hidden = isWeb;
  webBackgroundHint.hidden = !isWeb;
  searchModeOptions.forEach(option => {
    const selected = option.dataset.searchMode === settings.searchMode;
    option.classList.toggle('selected', selected);
    option.setAttribute('aria-checked', String(selected));
    const check = option.querySelector('.mode-option-check');
    if (check) check.hidden = !selected;
  });
  updateShortcutLabel();
  toggleClearButton();
}

function openSearchModeMenu({ focusCurrent = false } = {}) {
  hideSearchHistory();
  searchModeMenu.hidden = false;
  searchModeButton.setAttribute('aria-expanded', 'true');
  if (focusCurrent) {
    const current = searchModeOptions.find(option => option.dataset.searchMode === settings.searchMode);
    (current || searchModeOptions[0])?.focus();
  }
}

function closeSearchModeMenu(restoreFocus = false) {
  if (searchModeMenu.hidden) return;
  searchModeMenu.hidden = true;
  searchModeButton.setAttribute('aria-expanded', 'false');
  if (restoreFocus) searchModeButton.focus();
}

function switchSearchMode(value) {
  if (!storageReady) {
    showError('正在加载搜索偏好，请稍候');
    return;
  }
  const nextMode = normalizeSearchMode(value);
  const changed = settings.searchMode !== nextMode;
  const selectionStart = searchInput.selectionStart;
  const selectionEnd = searchInput.selectionEnd;
  clearTimeout(searchTimeout);
  searchTimeout = null;
  closeSearchModeMenu();
  closeBookmarkActions(false);
  hideSearchHistory();
  settings.searchMode = nextMode;
  commandOptions = [];
  selectedIndex = -1;
  searchInput.removeAttribute('aria-activedescendant');
  syncSearchModeUI();
  updateView();
  if (changed) persistSettings();
  searchInput.focus({ preventScroll: true });
  if (Number.isInteger(selectionStart) && Number.isInteger(selectionEnd)
    && typeof searchInput.setSelectionRange === 'function') {
    searchInput.setSelectionRange(selectionStart, selectionEnd);
  }
}

function handleSearchModeShortcut(event) {
  const mode = getSearchModeByShortcut(event);
  if (!mode) return false;
  event.preventDefault();
  switchSearchMode(mode);
  return true;
}

function handleSearchModeButtonKeydown(event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    openSearchModeMenu({ focusCurrent: true });
  } else if (event.key === 'Escape') {
    event.preventDefault();
    closeSearchModeMenu(true);
  }
}

function handleSearchModeMenuKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeSearchModeMenu(true);
    return;
  }
  if (event.key === 'Tab') {
    closeSearchModeMenu(true);
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const currentIndex = searchModeOptions.indexOf(document.activeElement);
  const nextIndex = event.key === 'Home' ? 0
    : event.key === 'End' ? searchModeOptions.length - 1
      : event.key === 'ArrowDown' ? (currentIndex + 1 + searchModeOptions.length) % searchModeOptions.length
        : (currentIndex - 1 + searchModeOptions.length) % searchModeOptions.length;
  searchModeOptions[nextIndex]?.focus();
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', async () => {
  bindEventListeners();
  updateShortcutLabel();
  showLoading(true);
  searchInput.focus();
  const storageResults = await Promise.allSettled([loadSettings(), loadHistory()]);
  storageReady = true;
  searchModeButton.disabled = false;
  applyTheme();
  await reloadBookmarkView();
  if (storageResults.some(result => result.status === 'rejected')) {
    showError('部分偏好未能读取，本次将使用默认设置');
  }
});

async function reloadBookmarkView({ preserveContext = false } = {}) {
  const generation = ++bookmarkViewGeneration;
  retryLoadButton.disabled = true;
  if (!allItems.length) showLoading(true);
  try {
    await loadBookmarks();
    if (generation !== bookmarkViewGeneration) return false;
    const historyChanged = pruneHistoryAgainstBookmarks();
    bookmarkLoadFailed = false;
    loadErrorState.hidden = true;
    showLoading(false);
    displayRecentBookmarks();
    displayPinnedBookmarks();
    updateView({ preserveContext });
    if (historyChanged) {
      saveHistory().catch(error => {
        console.error('清理使用记录失败:', error);
        showError('书签已加载，使用记录未能保存');
      });
    }
    return true;
  } catch (error) {
    if (generation !== bookmarkViewGeneration) return false;
    console.error('加载书签失败:', error);
    showLoading(false);
    bookmarkLoadFailed = true;
    loadErrorMessage.textContent = allItems.length
      ? '暂时无法刷新书签，当前列表仍可使用。'
      : '暂时无法读取书签，请重试。';
    if (isWebSearchMode()) {
      renderWebSearch();
      return false;
    }
    loadErrorState.hidden = false;
    if (!allItems.length) {
      emptyState.hidden = true;
      resultsSection.hidden = true;
      recentSection.hidden = true;
      pinnedSection.hidden = true;
      resultCount.textContent = '加载失败';
    }
    return false;
  } finally {
    if (generation === bookmarkViewGeneration) retryLoadButton.disabled = false;
  }
}

function bindEventListeners() {
  searchModeButton.addEventListener('click', event => {
    if (searchModeMenu.hidden) openSearchModeMenu({ focusCurrent: event.detail === 0 });
    else closeSearchModeMenu();
  });
  searchModeButton.addEventListener('keydown', handleSearchModeButtonKeydown);
  searchModeMenu.addEventListener('click', event => {
    const option = event.target instanceof Element ? event.target.closest('[data-search-mode]') : null;
    if (option && searchModeMenu.contains(option)) switchSearchMode(option.dataset.searchMode);
  });
  searchModeMenu.addEventListener('keydown', handleSearchModeMenuKeydown);
  searchInput.addEventListener('input', handleSearchWithDebounce);
  searchInput.addEventListener('compositionstart', () => {
    isSearchComposing = true;
    clearTimeout(searchTimeout);
    searchTimeout = null;
  });
  searchInput.addEventListener('compositionend', () => {
    isSearchComposing = false;
    handleSearchWithDebounce();
  });
  searchInput.addEventListener('focus', showSearchHistory);
  searchInput.addEventListener('click', showSearchHistory);
  searchInput.addEventListener('blur', () => {
    setTimeout(() => {
      if (document.activeElement !== searchInput && !searchHistoryEl.contains(document.activeElement)) {
        hideSearchHistory();
      }
    }, 140);
  });
  searchInput.addEventListener('keydown', handleKeyNavigation);
  searchHistoryEl.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!searchHistoryEl.contains(document.activeElement) && document.activeElement !== searchInput) {
        hideSearchHistory();
      }
    }, 0);
  });
  clearSearchButton.addEventListener('click', clearSearch);
  resultsContainer.addEventListener('click', handleResultsClick);
  resultsContainer.addEventListener('contextmenu', handleResultsContextMenu);
  resultsContainer.addEventListener('focusin', handleResultsFocus);
  resultsContainer.addEventListener('error', handleFaviconError, true);
  recentBookmarksEl.addEventListener('error', handleFaviconError, true);
  pinnedBookmarksEl.addEventListener('error', handleFaviconError, true);
  searchScopeButton.addEventListener('click', () => {
    searchScope = searchScope === 'folder' ? 'all' : 'folder';
    updateView();
    searchInput.focus();
  });
  toggleRecentButton.addEventListener('click', () => {
    settings.recentExpanded = !settings.recentExpanded;
    displayRecentBookmarks();
    persistSettings();
  });
  togglePinnedButton.addEventListener('click', () => {
    settings.pinnedExpanded = !settings.pinnedExpanded;
    displayPinnedBookmarks();
    persistSettings();
  });
  emptyClearButton.addEventListener('click', clearSearch);
  emptyScopeButton.addEventListener('click', () => {
    searchScope = 'all';
    updateView();
    searchInput.focus();
  });
  emptyFuzzyButton.addEventListener('click', () => {
    fuzzySearchToggle.checked = true;
    toggleFuzzySearch();
    searchInput.focus();
  });
  retryLoadButton.addEventListener('click', () => reloadBookmarkView({ preserveContext: true }));

  settingsButton.addEventListener('click', openSettings);
  closeSettings.addEventListener('click', closeSettingsPanel);
  settingsPanel.addEventListener('click', (event) => {
    if (event.target === settingsPanel) {
      closeSettingsPanel();
    }
  });
  settingsPanel.addEventListener('keydown', handleSettingsKeydown);

  themeModeInputs.forEach(input => {
    input.addEventListener('change', changeThemeMode);
  });
  colorThemeInputs.forEach(input => {
    input.addEventListener('change', changeColorTheme);
  });
  showFaviconToggle.addEventListener('change', toggleFavicon);
  fuzzySearchToggle.addEventListener('change', toggleFuzzySearch);
  clearHistoryButton.addEventListener('click', clearHistory);
  confirmCancelButton.addEventListener('click', () => closeConfirmation(false));
  confirmActionButton.addEventListener('click', () => closeConfirmation(true));
  confirmDialog.addEventListener('click', event => {
    if (event.target === confirmDialog) {
      closeConfirmation(false);
    }
  });
  confirmDialog.addEventListener('keydown', handleConfirmationKeydown);
  bookmarkActions.addEventListener('click', handleBookmarkAction);
  bookmarkActions.addEventListener('keydown', handleBookmarkActionsKeydown);
  bookmarkEditorForm.addEventListener('submit', saveBookmarkChanges);
  bookmarkEditor.addEventListener('keydown', handleBookmarkEditorKeydown);
  closeBookmarkEditor.addEventListener('click', () => closeBookmarkEditorDialog());
  cancelBookmarkEditor.addEventListener('click', () => closeBookmarkEditorDialog());
  bookmarkEditor.addEventListener('click', event => {
    if (event.target === bookmarkEditor) {
      closeBookmarkEditorDialog();
    }
  });
  shortcutHelpButton.addEventListener('click', openShortcutHelp);
  closeShortcutHelp.addEventListener('click', () => closeShortcutHelpDialog());
  shortcutHelp.addEventListener('click', event => {
    if (event.target === shortcutHelp) {
      closeShortcutHelpDialog();
    }
  });
  shortcutHelp.addEventListener('keydown', handleShortcutHelpKeydown);
  document.addEventListener('keydown', handleGlobalKeyboardShortcuts);
  document.addEventListener('focusin', event => {
    if (!searchModeMenu.hidden && event.target !== searchModeButton && !searchModeMenu.contains(event.target)) {
      closeSearchModeMenu();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (event.target instanceof Element && event.target !== searchModeButton
      && !searchModeButton.contains(event.target) && !searchModeMenu.contains(event.target)) {
      closeSearchModeMenu();
    }
    if (!bookmarkActions.hidden
      && !bookmarkActions.contains(event.target)
      && (!(event.target instanceof Element) || !event.target.closest('.bookmark-action-trigger'))) {
      closeBookmarkActions(false);
    }
  });
  contentArea.addEventListener('scroll', () => closeBookmarkActions(false), { passive: true });
  window.addEventListener('resize', () => closeBookmarkActions(false));
  systemThemeQuery.addEventListener('change', () => {
    if (settings.themeMode === 'system') {
      applyTheme();
    }
  });
  bindBookmarkChangeListeners();
}

function updateShortcutLabel() {
  const isMac = navigator.platform.toLowerCase().includes('mac');
  const primaryKeyLabel = isMac ? '⌘' : 'Ctrl';
  searchShortcut.textContent = isWebSearchMode() ? 'Enter' : isMac ? '⌘ ⇧ K' : 'Ctrl ⇧ K';
  backgroundShortcutLabels.forEach(label => {
    label.textContent = isMac ? '⌘ Enter' : 'Ctrl Enter';
  });
  primaryShortcutLabels.forEach(label => {
    const shortcutLabels = {
      folders: `${primaryKeyLabel} ↑ / ↓`,
      bounds: `${primaryKeyLabel} Home / End`,
      enter: `${primaryKeyLabel} Enter`,
      search: `${primaryKeyLabel} F`,
      help: `${primaryKeyLabel} /`
    };
    label.textContent = shortcutLabels[label.dataset.primaryShortcut] || label.textContent;
  });
}

// ==================== 书签数据 ====================
async function loadBookmarks() {
  const generation = ++bookmarkLoadGeneration;
  return new Promise((resolve, reject) => {
    chrome.bookmarks.getTree(nodes => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      try {
        if (generation === bookmarkLoadGeneration) {
          const index = createBookmarkIndex(nodes, item => ({
            ...prepareSearchItem(item),
            ...(item.url ? { displayUrl: getDisplayUrl(item.url) } : {})
          }));
          allItems = index.items;
          allBookmarks = index.bookmarks;
          itemsById = index.itemsById;
          foldersById = index.foldersById;
          itemsByParentId = index.itemsByParentId;
          if (currentFolderId !== null && !foldersById.has(String(currentFolderId))) {
            currentFolderId = null;
            navigationStack = [];
          }
        }
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
}

function addItemToParentIndex(item) {
  const key = item.parentId === null ? '__root__' : String(item.parentId);
  const siblings = itemsByParentId.get(key) || [];
  siblings.push(item);
  itemsByParentId.set(key, siblings);
}

function getItemsForParent(parentId) {
  return itemsByParentId.get(parentId === null ? '__root__' : String(parentId)) || [];
}

function bindBookmarkChangeListeners() {
  const bookmarkEvents = ['onCreated', 'onChanged', 'onMoved', 'onRemoved', 'onImportEnded'];
  bookmarkEvents.forEach(eventName => {
    const event = chrome.bookmarks?.[eventName];
    if (event?.addListener) {
      event.addListener(scheduleBookmarkRefresh);
    }
  });
}

function scheduleBookmarkRefresh() {
  clearTimeout(bookmarkRefreshTimeout);
  bookmarkRefreshTimeout = setTimeout(refreshBookmarks, 80);
}

async function refreshBookmarks() {
  await reloadBookmarkView({ preserveContext: true });
}

function pruneHistoryAgainstBookmarks() {
  const bookmarkMap = new Map(allBookmarks.map(item => [String(item.id), item]));
  let changed = false;
  const nextRecentBookmarks = recentBookmarks
    .map(recent => {
      const current = bookmarkMap.get(String(recent.id));
      if (!current) {
        changed = true;
        return null;
      }
      if (recent.title !== current.title
        || recent.url !== current.url
        || recent.path !== current.path
        || String(recent.parentId) !== String(current.parentId)) {
        changed = true;
      }
      return {
        id: current.id,
        type: 'bookmark',
        title: current.title,
        url: current.url,
        path: current.path,
        parentId: current.parentId
      };
    })
    .filter(Boolean);

  const nextUsageStats = Object.fromEntries(
    Object.entries(usageStats).filter(([id]) => bookmarkMap.has(String(id)))
  );
  if (Object.keys(nextUsageStats).length !== Object.keys(usageStats).length) {
    changed = true;
  }

  const nextPinnedIds = pinnedBookmarkIds.filter(id => bookmarkMap.has(String(id)));
  if (nextPinnedIds.length !== pinnedBookmarkIds.length) changed = true;
  pinnedBookmarkIds = nextPinnedIds;
  recentBookmarks = nextRecentBookmarks.slice(0, 4);
  usageStats = nextUsageStats;
  return changed;
}

function isCommandMode() {
  return !isWebSearchMode() && searchInput.value.startsWith('/') && !searchInput.value.startsWith('//');
}

function getSearchText() {
  return searchInput.value.startsWith('//') ? searchInput.value.slice(1) : searchInput.value;
}

function renderCommands() {
  hideSearchHistory();
  resultsContainer.innerHTML = '';
  resultsMore.innerHTML = '';
  resultsMore.hidden = true;
  recentSection.hidden = true;
  pinnedSection.hidden = true;
  searchScopeButton.hidden = true;
  emptyState.hidden = true;
  resultsSection.hidden = false;
  resultsTitle.textContent = '命令';
  resultsContainer.setAttribute('aria-label', '命令列表');
  commandOptions = getCommandSuggestions(searchInput.value);
  resultsMeta.textContent = commandOptions.length ? 'Tab 补全 · Enter 执行' : '没有匹配的命令，输入 /help 查看说明';
  resultCount.textContent = `${commandOptions.length} 个命令`;
  commandOptions.forEach((command, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bookmark-item';
    button.id = `command-item-${index}`;
    button.dataset.index = index;
    button.dataset.command = command.name;
    button.tabIndex = -1;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.innerHTML = `<span class="item-icon">${iconSvg('chevron-right')}</span><span class="item-copy"><span class="bookmark-title">${escapeHtml(command.label)}</span><span class="bookmark-meta">${escapeHtml(command.description)}</span></span>`;
    resultsContainer.appendChild(button);
  });
  setSelectedIndex(commandOptions.length && !isSearchComposing ? 0 : -1);
  enterActionLabel.textContent = '执行';
  updateNavigation();
  syncSearchExpandedState();
  contentArea.scrollTop = 0;
}

async function executeCommand(suggestion = commandOptions[selectedIndex]) {
  if (!isCommandMode() || isSearchComposing || commandBusy) return;
  if (/^\/\s/.test(searchInput.value)) {
    showError('未知命令，请输入 /help');
    return;
  }
  const text = searchInput.value.slice(1).trim().toLowerCase();
  const parts = text.split(/\s+/);
  const exact = commands.find(command => command.name === parts[0]);
  const command = exact || commands.find(item => item.name === suggestion?.name);
  if (!command) {
    showError('未知命令，请输入 /help');
    return;
  }
  const typedArgument = parts.slice(1).join(' ');
  if (!typedArgument && !command.args.includes('') && !/\s/.test(searchInput.value)) {
    searchInput.value = `/${command.name} `;
    renderCommands();
    return;
  }
  const argument = suggestion?.name === command.name && suggestion.argument !== undefined
    ? suggestion.argument : typedArgument;
  if (!command.args.includes(argument)) {
    showError(`参数错误，用法：${command.usage}`);
    return;
  }
  commandBusy = true;
  try {
    // Leave command mode before opening a modal so its focus restoration is safe.
    clearSearch();
    hideSearchHistory();
    switch (command.name) {
      case 'clear':
        await (argument === 'all' ? clearHistory() : clearSearchHistory({ focusConfirm: true }));
        break;
      case 'help': openShortcutHelp(); break;
      case 'settings': openSettings(); break;
      case 'home': navigateToFolder(null, { remember: false }); break;
      case 'back': handleBack(); break;
      case 'theme': changeThemeMode({ target: { value: argument } }); break;
      case 'fuzzy':
        fuzzySearchToggle.checked = argument === 'on';
        toggleFuzzySearch();
        break;
      case 'favicon':
        showFaviconToggle.checked = argument === 'on';
        toggleFavicon();
        break;
    }
  } catch (error) {
    console.error('执行命令失败:', error);
    showError('命令执行失败，请稍后重试');
  } finally {
    commandBusy = false;
  }
}

function handleCommandKeyboard(event) {
  if (!isCommandMode()) return false;
  if (isComposingKey(event)) return true;
  flushPendingSearch();
  if (event.key === 'Escape') {
    event.preventDefault();
    clearSearch();
    hideSearchHistory();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    executeCommand();
  } else if (event.key === 'Tab' && !event.shiftKey && commandOptions.length) {
    const suggestion = commandOptions[selectedIndex >= 0 ? selectedIndex : 0];
    if (suggestion.value !== searchInput.value) {
      event.preventDefault();
      searchInput.value = suggestion.value;
      renderCommands();
    }
  } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp')
    && !event.ctrlKey && !event.metaKey && !event.altKey && commandOptions.length) {
    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    setSelectedIndex((selectedIndex + direction + commandOptions.length) % commandOptions.length);
    scrollToSelected({ behavior: 'auto' });
  }
  return true;
}

// ==================== 搜索与排序 ====================
function handleSearchWithDebounce() {
  clearTimeout(searchTimeout);
  searchTimeout = null;
  toggleClearButton();
  hideSearchHistory();
  if (isCommandMode()) {
    updateView();
  } else if (!isSearchComposing) {
    searchTimeout = setTimeout(updateView, 140);
  }
}

function flushPendingSearch() {
  if (searchTimeout !== null) {
    updateView();
  }
}

function toggleClearButton() {
  const hasKeyword = Boolean(searchInput.value.trim());
  clearSearchButton.hidden = !hasKeyword;
  searchShortcut.hidden = hasKeyword;
}

function clearSearch() {
  clearTimeout(searchTimeout);
  searchInput.value = '';
  toggleClearButton();
  updateView();
  searchInput.focus();
  showSearchHistory();
}

function captureViewState() {
  return {
    folderId: currentFolderId,
    keyword: searchInput.value,
    scope: searchScope,
    selectedId: getSelectedResultContext()?.item.id || null,
    scrollTop: contentArea.scrollTop || 0,
    visibleLimit: visibleResultLimit
  };
}

function renderWebSearch() {
  const engine = getWebSearchEngine(settings.searchMode);
  if (!engine) return;
  const keyword = searchInput.value.trim();
  closeBookmarkActions(false);
  hideSearchHistory();
  commandOptions = [];
  recentSection.hidden = true;
  pinnedSection.hidden = true;
  loadErrorState.hidden = true;
  searchScopeButton.hidden = true;
  breadcrumb.hidden = true;
  webContextLabel.hidden = false;
  resultsMore.innerHTML = '';
  resultsMore.hidden = true;
  resultsContainer.innerHTML = '';
  resultsContainer.setAttribute('aria-label', '网页搜索动作');
  resultCount.textContent = engine.label;
  emptyClearButton.hidden = true;
  emptyScopeButton.hidden = true;
  emptyFuzzyButton.hidden = true;

  if (!keyword) {
    resultsSection.hidden = true;
    emptyState.hidden = false;
    emptyStateIcon.hidden = true;
    webEmptyBadge.hidden = false;
    webEmptyBadge.innerHTML = engineIcon(settings.searchMode);
    webEmptyShortcut.hidden = false;
    emptyTitle.textContent = `${engine.label} 搜索`;
    emptyMessage.textContent = '输入关键词开始网页搜索，按 Enter 在新标签页打开。';
    setSelectedIndex(-1);
  } else {
    emptyState.hidden = true;
    webEmptyBadge.hidden = true;
    webEmptyShortcut.hidden = true;
    resultsSection.hidden = false;
    resultsTitle.textContent = `${engine.label} 搜索`;
    resultsMeta.textContent = 'Enter 新标签页';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bookmark-item web-search-action';
    button.id = 'web-search-action';
    button.dataset.index = 0;
    button.dataset.itemType = 'web-search';
    button.tabIndex = -1;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.setAttribute('aria-label', `使用 ${engine.label} 搜索 ${keyword}`);
    button.innerHTML = `
      <span class="item-icon"><span class="engine-badge" aria-hidden="true">${engineIcon(settings.searchMode)}</span></span>
      <span class="item-copy">
        <span class="bookmark-title">使用 ${engine.label} 搜索</span>
        <span class="bookmark-meta">“${escapeHtml(keyword)}”</span>
      </span>
      <span class="item-enter-hint" aria-hidden="true">Enter 搜索</span>
    `;
    resultsContainer.appendChild(button);
    setSelectedIndex(isSearchComposing ? -1 : 0);
  }
  enterActionLabel.textContent = '搜索';
  syncSearchExpandedState();
  contentArea.scrollTop = 0;
}

async function executeWebSearch(disposition = 'foreground') {
  if (!isWebSearchMode() || isSearchComposing) return;
  if (!storageReady) {
    showError('正在加载搜索偏好，请稍候');
    return;
  }
  const keyword = searchInput.value.trim();
  if (!keyword) {
    showError('请输入搜索内容');
    searchInput.focus();
    return;
  }
  const url = buildWebSearchUrl(settings.searchMode, keyword);
  if (!url) return;
  recordSearchKeyword({ persist: false });
  const historyPromise = saveHistory().catch(error => {
    console.error('保存网页搜索历史失败:', error);
    showError('网页已打开，但搜索历史未能保存');
  });
  try {
    await openBookmarkTab(url, disposition);
  } catch (error) {
    console.error('打开网页搜索失败:', error);
    showError('无法打开网页搜索，请重试');
  }
  await historyPromise;
}

function updateView({ preserveContext = false, state = null } = {}) {
  clearTimeout(searchTimeout);
  searchTimeout = null;
  const previous = state || (preserveContext ? captureViewState() : null);
  closeBookmarkActions(false);
  if (isWebSearchMode()) {
    renderWebSearch();
    return;
  }
  breadcrumb.hidden = false;
  webContextLabel.hidden = true;
  loadErrorState.hidden = !bookmarkLoadFailed;
  if (bookmarkLoadFailed && !allItems.length) {
    commandOptions = [];
    resultsContainer.innerHTML = '';
    resultsMore.hidden = true;
    recentSection.hidden = true;
    pinnedSection.hidden = true;
    resultsSection.hidden = true;
    emptyState.hidden = true;
    searchScopeButton.hidden = true;
    resultCount.textContent = '加载失败';
    updateNavigation();
    syncSearchExpandedState();
    return;
  }
  if (isCommandMode()) {
    renderCommands();
    return;
  }
  commandOptions = [];
  resultsContainer.setAttribute('aria-label', '书签结果');
  const query = parseSearchQuery(getSearchText());
  const sourceItems = query.isEmpty
    ? getItemsForParent(currentFolderId)
    : currentFolderId === null || searchScope === 'all'
      ? allItems
      : getDescendantItems(currentFolderId, itemsByParentId);
  const itemsToDisplay = query.isEmpty
    ? [...sourceItems].sort(compareItems)
    : searchAndRank(sourceItems, query, { fuzzySearch: settings.fuzzySearch, usageStats });
  visibleResultLimit = previous?.visibleLimit || MAX_RENDERED_RESULTS;
  if (previous?.selectedId) {
    const selectedPosition = itemsToDisplay.findIndex(item => item.id === previous.selectedId);
    if (selectedPosition >= visibleResultLimit) {
      visibleResultLimit = Math.ceil((selectedPosition + 1) / MAX_RENDERED_RESULTS) * MAX_RENDERED_RESULTS;
    }
  }
  displayItems(itemsToDisplay, query, { selectedId: previous?.selectedId });
  updateStats(itemsToDisplay.length, query);
  updateNavigation();
  updateScopeControl(query);
  syncSearchExpandedState();
  contentArea.scrollTop = previous?.scrollTop || 0;
}

function updateScopeControl(query) {
  searchScopeButton.hidden = currentFolderId === null || query.isEmpty;
  searchScopeButton.textContent = searchScope === 'all' ? '全部书签' : '含子目录';
  searchScopeButton.title = searchScope === 'all'
    ? '当前搜索全部书签，点击切换到当前文件夹及子目录'
    : '当前搜索文件夹及子目录，点击切换到全部书签';
  searchScopeButton.setAttribute('aria-label', searchScopeButton.title);
  searchScopeButton.setAttribute('aria-pressed', String(searchScope === 'all'));
}

function compareItems(first, second) {
  if (first.type !== second.type) {
    return first.type === 'folder' ? -1 : 1;
  }

  return first.title.localeCompare(second.title, 'zh-CN', { sensitivity: 'base' });
}

// ==================== 结果渲染 ====================
function displayItems(items, query = parseSearchQuery(''), { append = false, selectedId = null } = {}) {
  closeBookmarkActions(false);
  const previousId = selectedId || (append ? getSelectedResultContext()?.item.id : null);
  const previousScroll = contentArea.scrollTop || 0;
  const startIndex = append ? resultsContainer.querySelectorAll('.bookmark-item').length : 0;
  if (!append) resultsContainer.innerHTML = '';
  resultsMore.innerHTML = '';
  resultsMore.hidden = true;
  const visibleItems = items.slice(0, visibleResultLimit);
  const showQuickAccess = query.isEmpty && currentFolderId === null;
  recentSection.hidden = !showQuickAccess || recentBookmarks.length === 0;
  pinnedSection.hidden = !showQuickAccess || pinnedBookmarkIds.length === 0;
  emptyState.hidden = items.length > 0;
  resultsSection.hidden = items.length === 0;
  if (!items.length) updateEmptyState(query);

  resultsTitle.textContent = !query.isEmpty ? '搜索结果' : currentFolderId === null ? '浏览' : '当前文件夹';
  if (!query.isEmpty) {
    resultsMeta.textContent = query.domains.length ? '域名筛选'
      : query.terms.length > 1 ? `${query.terms.length} 个关键词`
        : settings.fuzzySearch ? '模糊匹配' : '标题、网址与路径';
  } else {
    resultsMeta.textContent = currentFolderId === null ? '文件夹优先' : `${items.length} 项`;
  }
  if (items.length > visibleItems.length) {
    resultsMeta.textContent += `（${visibleItems.length}/${items.length}）`;
  }

  const fragment = document.createDocumentFragment();
  visibleItems.slice(startIndex).forEach((item, offset) => {
    fragment.appendChild(createItemElement(item, query, startIndex + offset));
  });
  resultsContainer.appendChild(fragment);

  if (items.length > visibleItems.length) {
    const moreButton = document.createElement('button');
    moreButton.type = 'button';
    moreButton.className = 'results-more-button';
    moreButton.textContent = `再显示 ${Math.min(MAX_RENDERED_RESULTS, items.length - visibleItems.length)} 项`;
    moreButton.addEventListener('click', () => {
      const selection = getSelectedResultContext()?.item.id;
      visibleResultLimit += MAX_RENDERED_RESULTS;
      displayItems(items, query, { append: true, selectedId: selection });
      updateStats(items.length, query);
      if (!query.isEmpty) searchInput.focus({ preventScroll: true });
    });
    resultsMore.appendChild(moreButton);
    resultsMore.hidden = false;
  }

  const previousIndex = previousId ? visibleItems.findIndex(item => item.id === previousId) : -1;
  const initialIndex = !query.isEmpty && !isSearchComposing && visibleItems.length ? 0 : -1;
  setSelectedIndex(previousIndex >= 0 ? previousIndex : initialIndex);
  if (append) contentArea.scrollTop = previousScroll;
}

function updateEmptyState(query) {
  emptyStateIcon.hidden = false;
  webEmptyBadge.hidden = true;
  webEmptyShortcut.hidden = true;
  emptyClearButton.hidden = query.isEmpty;
  emptyScopeButton.hidden = query.isEmpty || currentFolderId === null || searchScope === 'all';
  emptyFuzzyButton.hidden = query.isEmpty || settings.fuzzySearch || query.terms.length === 0;
  if (!query.isEmpty) {
    emptyTitle.textContent = '没有找到匹配项';
    emptyMessage.textContent = currentFolderId !== null && searchScope === 'folder'
      ? '已搜索当前文件夹及子目录，可以试试搜索全部书签。'
      : '试试更短的关键词，或开启模糊搜索。';
  } else if (currentFolderId !== null) {
    emptyTitle.textContent = '这个文件夹还没有书签';
    emptyMessage.textContent = '返回上一级，继续浏览其他文件夹。';
  } else {
    emptyTitle.textContent = '尚无书签';
    emptyMessage.textContent = '在浏览器中收藏网页后，就能在这里搜索。';
  }
}

function createItemElement(item, query, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = item.type === 'folder' ? 'bookmark-item folder-item' : 'bookmark-item';
  button.tabIndex = -1;
  button.setAttribute('role', 'option');
  button.setAttribute('aria-selected', 'false');
  button.dataset.index = index;
  button.dataset.itemId = item.id;
  button.dataset.itemType = item.type;
  button.id = `result-item-${index}`;

  const details = getMatchDetails(item, query, { fuzzySearch: settings.fuzzySearch });
  const highlightedTitle = highlightRanges(item.title, details.fields.title);
  const metaId = `result-meta-${index}`;
  button.setAttribute('aria-describedby', metaId);
  button.title = [item.title, item.url, item.path].filter(Boolean).join('\n');
  const matchLabels = { fuzzy: '模糊匹配', pinyin: '拼音匹配', initials: '首字母匹配' };
  const reason = matchLabels[details.primaryKind] || (details.primaryField === 'path' ? '路径匹配'
    : ['url', 'domain'].includes(details.primaryField) ? '网址匹配' : '');
  const reasonHtml = reason ? `<span class="match-reason">${reason}</span>` : '';

  if (item.type === 'folder') {
    button.setAttribute('aria-label', `进入文件夹 ${item.title}，包含 ${item.childCount} 个书签`);
    button.innerHTML = `
      <span class="item-icon">${iconSvg('folder')}</span>
      <span class="item-copy">
        <span class="bookmark-title">${highlightedTitle}</span>
        <span class="bookmark-meta" id="${metaId}"><span class="bookmark-path">${highlightRanges(item.path, details.fields.path)}</span>${reasonHtml}</span>
      </span>
      <span class="item-trailing">
        <span>${item.childCount}</span>
        ${iconSvg('chevron-right')}
      </span>
      <span class="item-enter-hint" aria-hidden="true">↵ 进入</span>
    `;

  } else {
    const displayUrl = item.displayUrl || getDisplayUrl(item.url);
    const faviconDomain = getFaviconDomain(item.url);
    const faviconUrl = settings.showFavicon ? getFaviconUrl(item.url, faviconDomain) : '';
    const iconContent = faviconUrl
      ? `<img src="${escapeHtml(faviconUrl)}" class="bookmark-favicon" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-favicon-domain="${escapeHtml(faviconDomain)}" alt="">`
      : iconSvg('globe');

    button.setAttribute('aria-label', `打开${pinnedBookmarkIds.includes(item.id) ? '已固定' : ''}书签 ${item.title}，${displayUrl}`);
    const displayRanges = getDisplayUrlRanges(item.url, displayUrl, details.fields.url);
    button.innerHTML = `
      <span class="item-icon">${iconContent}</span>
      <span class="item-copy">
        <span class="bookmark-title">${highlightedTitle}</span>
        <span class="bookmark-meta" id="${metaId}"><span class="bookmark-domain">${highlightRanges(displayUrl, displayRanges)}</span><span class="bookmark-path">${highlightRanges(item.path, details.fields.path)}</span>${reasonHtml}</span>
      </span>
      <span class="item-enter-hint" aria-hidden="true">↵ 打开</span>
    `;

    const row = document.createElement('div');
    row.className = 'bookmark-row';
    row.setAttribute('role', 'presentation');
    row.appendChild(button);

    const actionTrigger = document.createElement('button');
    actionTrigger.type = 'button';
    actionTrigger.className = 'bookmark-action-trigger';
    actionTrigger.tabIndex = -1;
    actionTrigger.title = '更多操作';
    actionTrigger.setAttribute('aria-label', `${item.title} 的更多操作`);
    actionTrigger.setAttribute('aria-haspopup', 'menu');
    actionTrigger.setAttribute('aria-expanded', 'false');
    actionTrigger.setAttribute('aria-controls', 'bookmarkActions');
    actionTrigger.innerHTML = iconSvg('more');
    row.appendChild(actionTrigger);

    return row;
  }

  return button;
}

function handleResultsFocus(event) {
  const itemElement = event.target instanceof Element
    ? event.target.closest('.bookmark-item')
    : null;
  if (!itemElement || !resultsContainer.contains(itemElement)) return;
  setSelectedIndex(Number(itemElement.dataset.index));
}

function handleResultsClick(event) {
  if (isWebSearchMode()) {
    const action = event.target instanceof Element ? event.target.closest('.web-search-action') : null;
    if (action && resultsContainer.contains(action)) executeWebSearch();
    return;
  }
  if (isCommandMode()) {
    const button = event.target instanceof Element ? event.target.closest('.bookmark-item') : null;
    if (button && resultsContainer.contains(button) && button.dataset.command) {
      executeCommand(commandOptions[Number(button.dataset.index)]);
    }
    return;
  }
  const actionTrigger = event.target instanceof Element
    ? event.target.closest('.bookmark-action-trigger')
    : null;
  if (actionTrigger && resultsContainer.contains(actionTrigger)) {
    event.stopPropagation();
    const row = actionTrigger.closest('.bookmark-row');
    const itemElement = row?.querySelector('.bookmark-item');
    const item = itemElement ? itemsById.get(String(itemElement.dataset.itemId)) : null;
    if (item) openBookmarkActions(item, { anchor: actionTrigger });
    return;
  }

  const itemElement = event.target instanceof Element
    ? event.target.closest('.bookmark-item')
    : null;
  if (!itemElement || !resultsContainer.contains(itemElement)) return;
  const item = itemsById.get(String(itemElement.dataset.itemId));
  if (!item) return;

  if (item.type === 'folder') {
    recordSearchKeyword();
    enterFolder(item.id);
  } else {
    recordSearchKeyword({ persist: false });
    openBookmark(item.url, item);
  }
}

function handleResultsContextMenu(event) {
  const itemElement = event.target instanceof Element
    ? event.target.closest('.bookmark-item')
    : null;
  if (!itemElement || !resultsContainer.contains(itemElement)) return;
  const item = itemsById.get(String(itemElement.dataset.itemId));
  if (!item || item.type !== 'bookmark') return;
  event.preventDefault();
  showContextMenu(event, item);
}

function handleFaviconError(event) {
  const favicon = event.target;
  if (!(favicon instanceof HTMLImageElement) || !favicon.classList.contains('bookmark-favicon')) return;
  if (favicon.dataset.faviconDomain) {
    if (failedFaviconDomains.size >= MAX_FAVICON_CACHE) failedFaviconDomains.delete(failedFaviconDomains.values().next().value);
    failedFaviconDomains.add(favicon.dataset.faviconDomain);
  }
      favicon.parentElement.innerHTML = iconSvg('globe');
}

function getFaviconUrl(url, knownDomain = '') {
  try {
    const domain = knownDomain || getFaviconDomain(url);
    if (!isPublicFaviconUrl(url) || !domain) return '';
    if (failedFaviconDomains.has(domain)) return '';
    if (faviconUrlCache.has(domain)) {
      const cachedUrl = faviconUrlCache.get(domain);
      faviconUrlCache.delete(domain);
      faviconUrlCache.set(domain, cachedUrl);
      return cachedUrl;
    }
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
    if (faviconUrlCache.size >= MAX_FAVICON_CACHE) {
      faviconUrlCache.delete(faviconUrlCache.keys().next().value);
    }
    faviconUrlCache.set(domain, faviconUrl);
    return faviconUrl;
  } catch {
    return '';
  }
}

function getFaviconDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

function getDisplayUrl(url) {
  if (displayUrlCache.has(url)) {
    const cachedDisplayUrl = displayUrlCache.get(url);
    displayUrlCache.delete(url);
    displayUrlCache.set(url, cachedDisplayUrl);
    return cachedDisplayUrl;
  }
  try {
    const parsedUrl = new URL(url);
    const path = parsedUrl.pathname === '/' ? '' : parsedUrl.pathname;
    const displayUrl = `${parsedUrl.host}${path}`;
    if (displayUrlCache.size >= MAX_DISPLAY_URL_CACHE) {
      displayUrlCache.delete(displayUrlCache.keys().next().value);
    }
    displayUrlCache.set(url, displayUrl);
    return displayUrl;
  } catch {
    return url;
  }
}

function getDisplayUrlRanges(url, displayUrl, ranges) {
  const directOffset = url.toLowerCase().indexOf(displayUrl.toLowerCase());
  const segments = directOffset >= 0
    ? [{ original: directOffset, displayed: 0, length: displayUrl.length }]
    : [];
  if (!segments.length) {
    try {
      const parsed = new URL(url);
      const authority = url.match(/^[a-z][a-z\d+.-]*:\/\/([^/?#]*)/i);
      if (authority) {
        const rawHost = authority[1].slice(authority[1].lastIndexOf('@') + 1);
        const hostOffset = authority[0].length - rawHost.length;
        const rawHostname = rawHost.startsWith('[')
          ? rawHost.slice(0, rawHost.indexOf(']') + 1)
          : rawHost.split(':')[0];
        if (rawHostname.toLowerCase() === parsed.hostname.toLowerCase()) {
          segments.push({ original: hostOffset, displayed: 0, length: parsed.hostname.length });
          if (parsed.port) {
            segments.push({ original: hostOffset + rawHostname.length, displayed: parsed.hostname.length, length: parsed.port.length + 1 });
          }
        }
        const rawPath = url.slice(authority[0].length).split(/[?#]/)[0];
        if (parsed.pathname !== '/' && rawPath === parsed.pathname) {
          segments.push({ original: authority[0].length, displayed: parsed.host.length, length: rawPath.length });
        }
      }
    } catch { /* A malformed URL is displayed verbatim. */ }
  }
  return segments.flatMap(segment => ranges
    .filter(range => range.end > segment.original && range.start < segment.original + segment.length)
    .map(range => ({
      start: segment.displayed + Math.max(0, range.start - segment.original),
      end: segment.displayed + Math.min(segment.length, range.end - segment.original)
    })));
}

function getSiteInitial(bookmark) {
  const source = getDisplayUrl(bookmark.url || '') || bookmark.title || '?';
  return source.charAt(0).toUpperCase();
}

function highlightRanges(text, ranges = []) {
  const value = String(text);
  const merged = [];
  for (const range of [...ranges].sort((first, second) => first.start - second.start)) {
    const start = Math.max(0, Math.min(value.length, range.start));
    const end = Math.max(start, Math.min(value.length, range.end));
    if (end === start) continue;
    const previous = merged[merged.length - 1];
    if (previous && previous.end >= start) previous.end = Math.max(previous.end, end);
    else merged.push({ start, end });
  }
  let cursor = 0;
  let html = '';
  for (const range of merged) {
    html += escapeHtml(value.slice(cursor, range.start));
    html += `<mark class="highlight">${escapeHtml(value.slice(range.start, range.end))}</mark>`;
    cursor = range.end;
  }
  return html + escapeHtml(value.slice(cursor));
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function iconSvg(name) {
  const paths = {
    folder: '<path d="M3 7.5h6l2 2H21v9.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5Z"></path><path d="M3 7.5V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v2.5"></path>',
    globe: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.2 2.5 3.3 5.5 3.3 9S14.2 18.5 12 21c-2.2-2.5-3.3-5.5-3.3-9S9.8 5.5 12 3Z"></path>',
    'chevron-right': '<path d="m9 18 6-6-6-6"></path>',
    'external-link': '<path d="M14 4h6v6M20 4l-9 9"></path><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"></path>',
    history: '<path d="M4.5 9A8 8 0 1 1 4 15"></path><path d="M4 4v5h5M12 8v4l3 2"></path>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"></path>',
    close: '<path d="m6 6 12 12M18 6 6 18"></path>',
    more: '<circle cx="5" cy="12" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle>'
  };

  const theme = settings.colorTheme;
  const shapes = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    settings: '<path d="M3 7h18M3 17h18"/><rect x="6" y="4" width="4" height="6" rx="1"/><rect x="14" y="14" width="4" height="6" rx="1"/>',
    edit: '<path d="m4 16-1 5 5-1L21 7l-4-4Z M14 6l4 4"/>',
    pin: '<path d="M8 3h8l-1 7 4 4H5l4-4Z M12 14v8"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="1"/><path d="M15 8V3H3v12h5"/>',
    warning: '<path d="M12 3 2 21h20Z M12 9v5m0 3v1"/>'
  };
  if (name === 'brand') {
    const brands = {
      classic: '<path fill="currentColor" stroke="none" d="M6 3h3v3h6V3h3v3h3v12h-3v3h-3v-3H9v3H6v-3H3V6h3Zm0 6v3h3V9Zm9 0v3h3V9Z"/>',
      ocean: `<defs>
  <linearGradient id="liquid-brand-tile" x1="3" y1="3" x2="21" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity=".3"/><stop offset=".42" stop-color="#E9F4F5" stop-opacity=".07"/><stop offset="1" stop-color="#89AFB8" stop-opacity=".06"/></linearGradient>
  <linearGradient id="liquid-brand-edge" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity=".98"/><stop offset=".38" stop-color="#FFFFFF" stop-opacity=".36"/><stop offset=".72" stop-color="#6C919A" stop-opacity=".2"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".62"/></linearGradient>
  <linearGradient id="liquid-brand-mint" x1="5" y1="6" x2="13" y2="18" gradientUnits="userSpaceOnUse"><stop stop-color="#BFEADF"/><stop offset=".5" stop-color="#79C9B7"/><stop offset="1" stop-color="#4C988B"/></linearGradient>
  <linearGradient id="liquid-brand-pearl" x1="13" y1="5" x2="20" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity=".94"/><stop offset=".42" stop-color="#F3FAFB" stop-opacity=".66"/><stop offset="1" stop-color="#C4DCE1" stop-opacity=".42"/></linearGradient>
  <linearGradient id="liquid-brand-reflection" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".48" stop-color="#FFFFFF" stop-opacity=".78"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
  <clipPath id="liquid-brand-bookmark-clip"><path d="M14.4 4.9h3.5q1.4 0 1.4 1.4v14.1l-3.8-2.7-3.8 2.7V6.3q0-1.4 1.4-1.4Z"/></clipPath>
  <clipPath id="liquid-brand-tile-clip"><path d="M5 2.8h14q2.2 0 2.2 2.2v14q0 2.2-2.2 2.2H5q-2.2 0-2.2-2.2V5q0-2.2 2.2-2.2Z"/></clipPath>
  <filter id="liquid-brand-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter>
  <filter id="liquid-brand-specular" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation=".55" result="blur"/><feSpecularLighting in="blur" surfaceScale="3" specularConstant=".75" specularExponent="18" lighting-color="#FFFFFF" result="specular"><feDistantLight azimuth="225" elevation="55"/></feSpecularLighting><feComposite in="specular" in2="SourceAlpha" operator="in" result="lit"/><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter>
</defs>
<path d="M5 3.7h14q2.2 0 2.2 2.2v14q0 2.2-2.2 2.2H5q-2.2 0-2.2-2.2v-14q0-2.2 2.2-2.2Z" fill="#41636B" fill-opacity=".2" stroke="#FFFFFF" stroke-opacity=".16" stroke-width=".7"/>
<path d="M5 2.8h14q2.2 0 2.2 2.2v14q0 2.2-2.2 2.2H5q-2.2 0-2.2-2.2V5q0-2.2 2.2-2.2Z" fill="url(#liquid-brand-tile)" stroke="url(#liquid-brand-edge)" stroke-width=".55"/>
<g clip-path="url(#liquid-brand-tile-clip)"><path d="M-4 20 20-4" fill="none" stroke="url(#liquid-brand-reflection)" stroke-width="3" opacity=".28"/></g>
<path d="M3.45 17.8v1.1q0 1.75 1.75 1.75h13.6q1.75 0 1.75-1.75v-1.1" fill="none" stroke="#FFFFFF" stroke-opacity=".3" stroke-width=".65" stroke-linecap="round"/>
<ellipse cx="8" cy="4.1" rx="6.8" ry="2.3" fill="#FFFFFF" stroke="none" opacity=".32" filter="url(#liquid-brand-blur)"/>
<path d="M4.2 6.2C4.6 4.1 6.5 3.35 10 3.35h8.2" fill="none" stroke="#FFFFFF" stroke-opacity=".82" stroke-width=".65" stroke-linecap="round"/>
<g transform="translate(0 .75)" opacity=".32" filter="url(#liquid-brand-blur)"><path d="M5.6 7.2h7.1M5.6 11.8h5.7M5.6 16.4h7.1" fill="none" stroke="#174B46" stroke-width="2" stroke-linecap="round"/><path d="M14.4 4.9h3.5q1.4 0 1.4 1.4v14.1l-3.8-2.7-3.8 2.7V6.3q0-1.4 1.4-1.4Z" fill="#174B46" stroke="none"/></g>
<g filter="url(#liquid-brand-specular)"><path d="M5.6 7.2h7.1M5.6 11.8h5.7M5.6 16.4h7.1" fill="none" stroke="url(#liquid-brand-mint)" stroke-width="1.7" stroke-linecap="round"/><path d="M14.4 4.9h3.5q1.4 0 1.4 1.4v14.1l-3.8-2.7-3.8 2.7V6.3q0-1.4 1.4-1.4Z" fill="none" stroke="#D9F3F5" stroke-opacity=".35" stroke-width="2.2" filter="url(#liquid-brand-blur)"/><path d="M14.4 4.9h3.5q1.4 0 1.4 1.4v14.1l-3.8-2.7-3.8 2.7V6.3q0-1.4 1.4-1.4Z" fill="url(#liquid-brand-pearl)" stroke="#FFFFFF" stroke-opacity=".66" stroke-width=".45"/><g clip-path="url(#liquid-brand-bookmark-clip)"><path d="M9 17 22 4" fill="none" stroke="url(#liquid-brand-reflection)" stroke-width="2.4" opacity=".72"/><path d="M12 19 23 8" fill="none" stroke="#FFFFFF" stroke-opacity=".3" stroke-width=".6"/></g><path d="M13.1 6.8q.3-1.25 1.8-1.25h3.1" fill="none" stroke="#FFFFFF" stroke-opacity=".9" stroke-width=".7" stroke-linecap="round"/></g>
<circle cx="18.3" cy="7.2" r="1.25" fill="#FFFFFF" stroke="none" opacity=".28"/>`,
      matcha: '<path d="M3 4h18v16H3ZM7 8l4 4-4 4M13 16h5"/>',
      mono: '<path fill="currentColor" stroke="none" d="M4 3h7c7 0 10 4 10 9s-3 9-10 9H4Zm5 4v10h2c4 0 5-2 5-5s-1-5-5-5Z"/>',
      sunset: '<path d="m12 2 3 3 4 1 1 4 2 2-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-2 1-4 4-1Z"/><circle cx="12" cy="12" r="6"/><path d="M9 8h6v9l-3-2-3 2Z"/>',
      candy: '<circle class="icon-soft-fill" cx="6" cy="6" r="4"/><circle class="icon-soft-fill" cx="18" cy="6" r="4"/><rect class="icon-soft-fill" x="3" y="5" width="18" height="17" rx="8"/><path d="M8 11v1m8-1v1M10 16q2 2 4 0"/><ellipse cx="12" cy="15" rx="2" ry="1.5"/>'
    };
    return `<svg viewBox="0 0 24 24" data-icon="brand" aria-hidden="true">${brands[theme] || brands.classic}</svg>`;
  }
  let shape = shapes[name] || paths[name] || paths.globe;
  if (theme === 'classic') {
    const pixels = {
      folder: 'M3 5h7v3h11v12H3Z M3 11h18',
      globe: 'M7 3h10v3h3v12h-3v3H7v-3H4V6h3Z M4 12h16M10 3v18M14 3v18',
      search: 'M5 3h9v3h3v9h-3v3H5v-3H2V6h3Z M17 17h3v3h3',
      settings: 'M3 6h18M3 18h18M7 3v6h4V3ZM13 15v6h4v-6Z',
      'chevron-right': 'M8 4h4v4h4v8h-4v4H8v-4h4V8H8Z',
      close: 'M4 4h4v4h4v4h4V8h4V4M4 20h4v-4h4v-4M16 16h4v4',
      more: 'M3 10h4v4H3ZM10 10h4v4h-4ZM17 10h4v4h-4Z',
      trash: 'M3 6h18M8 6V3h8v3M6 9v12h12V9M10 9v9M14 9v9',
      edit: 'M3 17h4v4H3ZM7 13h4v4H7ZM11 9h4v4h-4ZM15 5h4v4h-4ZM19 2h3v3h-3Z',
      pin: 'M6 3h12v4h-3v4h4v4H5v-4h4V7H6ZM12 15v7',
      copy: 'M8 8h13v13H8ZM3 15V3h12v5',
      history: 'M3 3v6h6M3 9V6h3V3h12v3h3v12h-3v3H6v-3H3M12 6v6h5',
      warning: 'M10 3h4v4h3v4h3v4h3v6H1v-6h3v-4h3V7h3ZM12 9v6m0 3v1',
      'external-link': 'M13 3h8v8M18 6h-3v3h-3v3H9v3M9 5H3v16h16v-6'
    };
    shape = `<path d="${pixels[name] || pixels.globe}"/>`;
  } else if (theme === 'matcha') {
    const terminal = {
      folder: 'M8 9h3v3h5v5H8Z',
      globe: 'M9 9h6v6H9ZM15 9v8h-5v-2',
      search: 'M9 8h6v4h-3v2M12 17v1',
      settings: 'M8 10h8M8 14h8',
      edit: 'M9 17l6-10',
      pin: 'M9 8h6l-1 4 2 2H8l2-2ZM12 14v4',
      copy: 'M10 10h6v7h-6ZM8 14V7h6v3',
      warning: 'M12 7v7M12 17v1',
      trash: 'M9 9l6 7M15 9l-6 7M8 7h8',
      close: 'M9 9l6 6M15 9l-6 6',
      more: 'M8 15h1M12 15h1M16 15h1',
      history: 'M8 12v-4h8v8h-5M12 9v3h3',
      'chevron-right': 'M8 8l5 4-5 4M14 17h4',
      'external-link': 'M8 16l8-8M11 8h5v5'
    };
    shape = `<path d="M6 4H3v16h3M18 4h3v16h-3"/><path d="${terminal[name] || terminal.globe}"/>`;
  } else if (theme === 'sunset') {
    const stamps = {
      folder: '<path d="M3 6h7l2 3h9v11H3ZM3 12h18M6 15h2m2 0h2m2 0h2M6 18h10"/>',
      globe: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M3 12h18M12 3v18M6 6l12 12"/>',
      search: '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="4"/><path d="m15 15 6 6m-8-5 6 6"/>'
    };
    shape = stamps[name] || `<g transform="translate(3 3) scale(.75)">${shape}</g><path d="M2 6V2h4M18 2h4v4M22 18v4h-4M6 22H2v-4"/>`;
  } else if (theme === 'candy') {
    const gummy = {
      folder: '<path d="M2 8Q2 3 7 3h3q2 0 3 3h4q5 0 5 5v6q0 5-5 5H7q-5 0-5-5Z"/><path d="M7 12h10"/>',
      globe: '<rect x="2" y="2" width="20" height="20" rx="8"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
      search: '<rect x="2" y="2" width="16" height="16" rx="7"/><path d="m17 17 4 4"/>',
      settings: '<rect x="2" y="3" width="20" height="7" rx="3.5"/><rect x="2" y="14" width="20" height="7" rx="3.5"/><circle cx="8" cy="6.5" r="1"/><circle cx="16" cy="17.5" r="1"/>',
      more: '<circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/>',
      trash: '<path d="M4 7h16M9 7V4q3-3 6 0v3M5 7l1 11q0 4 6 4t6-4l1-11M10 11v6m4-6v6"/>',
      close: '<path d="m7 7 10 10M17 7 7 17"/>',
      'chevron-right': '<path d="m9 5 5 5q2 2 0 4l-5 5"/>',
      pin: '<path d="M8 3q4-2 8 0l-1 7q6 4 3 6H6q-3-2 3-6ZM12 16v6"/>',
      copy: '<rect x="8" y="8" width="14" height="14" rx="5"/><path d="M15 8V6q0-4-4-4H6Q2 2 2 6v5q0 4 4 4h2"/>',
      edit: '<path d="M4 16 16 4q4-4 6 2 1 2-2 4L8 22H3Z M14 6l5 5"/>',
      history: '<path d="M3 10q0-8 9-8t9 10-9 10q-6 0-8-5M2 3v7h7M12 7v6l4 2"/>',
      warning: '<path d="M9 4q3-4 6 0l7 13q2 5-4 5H6q-6 0-4-5ZM12 9v5m0 4v1"/>',
      'external-link': '<path d="M14 3h7v7M21 3l-9 9M9 5H7q-5 0-5 5v7q0 5 5 5h10q5 0 5-5v-3"/>'
    };
    shape = gummy[name] || gummy.globe;
    if (['folder', 'search', 'copy', 'pin'].includes(name)) {
      shape = shape.replace('<path ', '<path class="icon-soft-fill" ').replace('<rect ', '<rect class="icon-soft-fill" ');
    }
  } else if (theme === 'mono') {
    shape = `<g transform="translate(2 2) scale(.833333)">${shape}</g>`;
    if (name === 'more') shape = '<path fill="currentColor" stroke="none" d="M4 11h2v2H4ZM11 11h2v2h-2ZM18 11h2v2h-2Z"/>';
    if (name === 'pin') shape = '<path fill="currentColor" stroke="none" d="M8 4h8l-1 6 3 4H6l3-4Z"/><path d="M12 14v7"/>';
  }
  return `<svg viewBox="0 0 24 24" data-icon="${name}" aria-hidden="true">${shape}</svg>`;
}

// ==================== 键盘导航 ====================
function isComposingKey(event) {
  // Some IMEs finish composition before dispatching their confirming keydown.
  return isSearchComposing || event.isComposing || event.keyCode === 229;
}

function handleKeyNavigation(event) {
  if (isComposingKey(event) || isKeyboardLayerOpen()) return;
  if (handleSearchModeShortcut(event)) return;
  if (handleCommandKeyboard(event)) return;
  if (handleEnhancedKeyboardShortcut(event)) return;

  const hasNavigationModifier = event.altKey || event.ctrlKey || event.metaKey;
  if (!searchHistoryEl.hidden) {
    const historyItems = searchHistoryEl.querySelectorAll('.history-item:not(.clear-history-item)');

    if (event.key === 'ArrowDown' && !hasNavigationModifier && historyItems.length > 0) {
      event.preventDefault();
      setHistorySelectedIndex((historySelectedIndex + 1) % historyItems.length);
      return;
    }

    if (event.key === 'ArrowUp' && !hasNavigationModifier && historyItems.length > 0) {
      event.preventDefault();
      setHistorySelectedIndex((historySelectedIndex - 1 + historyItems.length) % historyItems.length);
      return;
    }

    if (event.key === 'Enter' && !hasNavigationModifier && !event.shiftKey) {
      event.preventDefault();
      if (historySelectedIndex >= 0) {
        historyItems[historySelectedIndex].click();
      }
      return;
    }
  }

  if (isWebSearchMode()) {
    handleWebSearchKeyboard(event);
    return;
  }

  const bookmarkItems = resultsContainer.querySelectorAll('.bookmark-item');
  const totalItems = bookmarkItems.length;

  if (event.key === 'Escape') {
    event.preventDefault();
    handleEscapeNavigation();
    return;
  }

  if (totalItems === 0) return;

  switch (event.key) {
    case 'ArrowDown':
      if (hasNavigationModifier) break;
      event.preventDefault();
      setSelectedIndex((selectedIndex + 1) % totalItems);
      scrollToSelected({ behavior: 'auto' });
      break;

    case 'ArrowUp':
      if (hasNavigationModifier) break;
      event.preventDefault();
      setSelectedIndex((selectedIndex - 1 + totalItems) % totalItems);
      scrollToSelected({ behavior: 'auto' });
      break;

    case 'Enter':
      event.preventDefault();
      {
        const selectedItem = bookmarkItems[selectedIndex >= 0 ? selectedIndex : 0];
        const item = itemsById.get(String(selectedItem.dataset.itemId));
        const openInBackground = (event.ctrlKey || event.metaKey) && item?.type === 'bookmark';
        const openInCurrentTab = event.shiftKey && item?.type === 'bookmark';

        if (openInBackground || openInCurrentTab) {
          recordSearchKeyword({ persist: false });
          openBookmark(item.url, item, openInCurrentTab ? 'current' : 'background');
        } else {
          selectedItem.click();
        }
      }
      break;
  }
}

function handleWebSearchKeyboard(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    handleEscapeNavigation();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const disposition = event.shiftKey ? 'current'
      : event.ctrlKey || event.metaKey ? 'background' : 'foreground';
    executeWebSearch(disposition);
  }
}

function handleGlobalKeyboardShortcuts(event) {
  if (event.defaultPrevented || isKeyboardLayerOpen() || isComposingKey(event)) return;
  if (handleSearchModeShortcut(event)) return;
  if (event.target === searchModeButton || searchModeMenu.contains(event.target)) return;
  if (handleCommandKeyboard(event)) return;
  if (handleEnhancedKeyboardShortcut(event)) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    handleEscapeNavigation();
    return;
  }

  if (isWebSearchMode()) return;

  const focusedResult = document.activeElement instanceof Element
    ? document.activeElement.closest('.bookmark-item')
    : null;
  if (focusedResult && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault();
    moveFocusedResultSelection(event.key === 'ArrowDown' ? 1 : -1);
  }
}

function handleEscapeNavigation() {
  if (!searchModeMenu.hidden) {
    closeSearchModeMenu(true);
  } else if (!searchHistoryEl.hidden) {
    hideSearchHistory();
  } else if (searchInput.value) {
    clearSearch();
  } else if (isWebSearchMode()) {
    if (document.activeElement !== searchInput) searchInput.focus();
    else window.close();
  } else if (currentFolderId !== null) {
    handleBack();
  } else if (document.activeElement !== searchInput) {
    searchInput.focus();
  } else {
    window.close();
  }
}

function isKeyboardLayerOpen() {
  return !settingsPanel.hidden
    || !confirmDialog.hidden
    || !bookmarkActions.hidden
    || !bookmarkEditor.hidden
    || !shortcutHelp.hidden;
}

function handleEnhancedKeyboardShortcut(event) {
  if (isComposingKey(event) || isCommandMode()) return false;
  const usesResults = document.activeElement === searchInput || resultsContainer.contains(document.activeElement);
  if (usesResults && ['Enter', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End',
    'PageDown', 'PageUp', 'F2', 'F10', 'ContextMenu'].includes(event.key)) {
    flushPendingSearch();
  }
  const webMode = isWebSearchMode();
  const selection = !webMode && usesResults ? getSelectedResultContext() : null;
  const intent = getShortcutIntent(event, {
    hasSelection: Boolean(selection),
    inFolder: !webMode && currentFolderId !== null,
    isInputFocused: document.activeElement === searchInput,
    searchEmpty: searchInput.value.length === 0,
    selectedType: selection?.item.type || null
  });
  if (!intent) return false;
  if (webMode && !['focus-search', 'show-shortcuts'].includes(intent)) return false;
  if (!usesResults && !['focus-search', 'show-shortcuts', 'parent-folder'].includes(intent)) return false;

  event.preventDefault();
  executeShortcutIntent(intent, selection);
  return true;
}

function executeShortcutIntent(intent, selection) {
  switch (intent) {
    case 'focus-search':
      searchInput.focus();
      searchInput.select();
      if (!searchInput.value) showSearchHistory();
      break;
    case 'show-shortcuts':
      openShortcutHelp();
      break;
    case 'parent-folder':
      handleBack();
      break;
    case 'enter-folder':
      activateSelectedFolder(selection);
      break;
    case 'next-folder':
      selectAdjacentFolder(1);
      break;
    case 'previous-folder':
      selectAdjacentFolder(-1);
      break;
    case 'first-result':
      selectResultBoundary('first');
      break;
    case 'last-result':
      selectResultBoundary('last');
      break;
    case 'page-down':
      moveSelectionByPage(1);
      break;
    case 'page-up':
      moveSelectionByPage(-1);
      break;
    case 'bookmark-actions':
      openSelectedBookmarkActions(selection);
      break;
    case 'open-background':
      recordSearchKeyword({ persist: false });
      openBookmark(selection.item.url, selection.item, 'background');
      break;
    case 'open-current':
      recordSearchKeyword({ persist: false });
      openBookmark(selection.item.url, selection.item, 'current');
      break;
    case 'edit-bookmark':
      openBookmarkEditor(selection.item, selection.element);
      break;
    case 'delete-bookmark':
      deleteBookmarkWithConfirmation(selection.item);
      break;
  }
}

function getSelectedResultContext() {
  const resultItems = [...resultsContainer.querySelectorAll('.bookmark-item')];
  let element = resultsContainer.querySelector('.bookmark-item.selected');

  if (!element && document.activeElement instanceof Element) {
    const focusedItem = document.activeElement.closest('.bookmark-item');
    if (focusedItem && resultsContainer.contains(focusedItem)) {
      element = focusedItem;
    }
  }

  if (!element) return null;
  const index = resultItems.indexOf(element);
  const item = itemsById.get(String(element.dataset.itemId));
  return item ? { element, index, item } : null;
}

function selectAdjacentFolder(direction) {
  hideSearchHistory();
  const resultItems = [...resultsContainer.querySelectorAll('.bookmark-item')];
  if (resultItems.length === 0) return;

  const startIndex = selectedIndex >= 0
    ? selectedIndex
    : direction > 0 ? -1 : 0;

  for (let offset = 1; offset <= resultItems.length; offset++) {
    const index = (startIndex + direction * offset + resultItems.length) % resultItems.length;
    if (resultItems[index].dataset.itemType === 'folder') {
      setSelectedIndex(index);
      scrollToSelected({ behavior: 'auto' });
      syncFocusedResultToSelection();
      return;
    }
  }

  showError('当前列表中没有文件夹');
}

function activateSelectedFolder(selection = getSelectedResultContext()) {
  if (selection?.item.type === 'folder') {
    selection.element.click();
    return;
  }

  selectAdjacentFolder(1);
}

function selectResultBoundary(position) {
  hideSearchHistory();
  const resultItems = resultsContainer.querySelectorAll('.bookmark-item');
  if (resultItems.length === 0) return;

  setSelectedIndex(position === 'first' ? 0 : resultItems.length - 1);
  scrollToSelected();
  syncFocusedResultToSelection();
}

function moveSelectionByPage(direction) {
  hideSearchHistory();
  const resultItems = resultsContainer.querySelectorAll('.bookmark-item');
  if (resultItems.length === 0) return;

  const visibleItemCount = Math.max(1, Math.floor(contentArea.clientHeight / 59));
  const startIndex = selectedIndex >= 0
    ? selectedIndex
    : direction > 0 ? -1 : resultItems.length;
  const nextIndex = Math.max(
    0,
    Math.min(resultItems.length - 1, startIndex + direction * visibleItemCount)
  );
  setSelectedIndex(nextIndex);
  scrollToSelected();
  syncFocusedResultToSelection();
}

function moveFocusedResultSelection(direction) {
  const resultItems = [...resultsContainer.querySelectorAll('.bookmark-item')];
  if (resultItems.length === 0) return;

  const currentSelection = getSelectedResultContext();
  const currentIndex = currentSelection?.index ?? (direction > 0 ? -1 : 0);
  const nextIndex = (currentIndex + direction + resultItems.length) % resultItems.length;
  setSelectedIndex(nextIndex);
  resultItems[nextIndex].focus({ preventScroll: true });
  scrollToSelected({ behavior: 'auto' });
}

function syncFocusedResultToSelection() {
  if (!(document.activeElement instanceof Element)
    || !resultsContainer.contains(document.activeElement)) return;

  resultsContainer.querySelector('.bookmark-item.selected')?.focus({ preventScroll: true });
}

function openSelectedBookmarkActions(selection = getSelectedResultContext()) {
  if (!selection || selection.item.type !== 'bookmark') return;

  const actionTrigger = selection.element
    .closest('.bookmark-row')
    ?.querySelector('.bookmark-action-trigger');
  openBookmarkActions(selection.item, { anchor: actionTrigger || selection.element });
}

function setSelectedIndex(index) {
  const bookmarkItems = resultsContainer.querySelectorAll('.bookmark-item');
  const previous = resultsContainer.querySelector('.bookmark-item.selected');
  if (previous) {
    previous.classList.remove('selected');
    previous.setAttribute('aria-selected', 'false');
  }
  if (index >= 0 && index < bookmarkItems.length) {
    selectedIndex = index;
    bookmarkItems[index].classList.add('selected');
    bookmarkItems[index].setAttribute('aria-selected', 'true');
    searchInput.setAttribute('aria-activedescendant', bookmarkItems[index].id);
  } else {
    selectedIndex = -1;
    searchInput.removeAttribute('aria-activedescendant');
  }
  const target = bookmarkItems[selectedIndex >= 0 ? selectedIndex : 0];
  enterActionLabel.textContent = isCommandMode() ? '执行'
    : isWebSearchMode() ? '搜索' : target?.dataset.itemType === 'folder' ? '进入' : '打开';
}

function scrollToSelected({ behavior = 'auto' } = {}) {
  const selectedItem = resultsContainer.querySelector('.bookmark-item.selected');
  if (!selectedItem) return;
  if (typeof contentArea.scrollBy !== 'function') {
    selectedItem.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    return;
  }
  const itemRect = selectedItem.getBoundingClientRect();
  const areaRect = contentArea.getBoundingClientRect();
  const headingHeight = document.querySelector('.results-heading')?.offsetHeight || 0;
  const top = areaRect.top + headingHeight;
  const delta = itemRect.top < top ? itemRect.top - top
    : itemRect.bottom > areaRect.bottom ? itemRect.bottom - areaRect.bottom : 0;
  if (delta) contentArea.scrollBy({ top: delta, behavior: reducedMotionQuery.matches ? 'auto' : behavior });
}

// ==================== 文件夹导航 ====================
function updateNavigation() {
  breadcrumb.innerHTML = '';
  const crumbs = [{ id: null, title: '全部书签' }, ...getFolderChain(currentFolderId)];
  const addSeparator = () => {
    const separator = document.createElement('span');
    separator.className = 'breadcrumb-separator';
    separator.textContent = '/';
    separator.setAttribute('aria-hidden', 'true');
    breadcrumb.appendChild(separator);
  };
  const createCrumb = (crumb, isCurrent = false) => {
    const element = document.createElement(isCurrent ? 'span' : 'button');
    if (!isCurrent) {
      element.type = 'button';
      element.addEventListener('click', () => navigateToFolder(crumb.id, { remember: false }));
    } else {
      element.setAttribute('aria-current', 'page');
    }
    element.className = 'breadcrumb-item';
    element.textContent = crumb.title;
    element.title = crumb.title;
    return element;
  };
  if (crumbs.length <= 3) {
    crumbs.forEach((crumb, index) => {
      if (index) addSeparator();
      breadcrumb.appendChild(createCrumb(crumb, index === crumbs.length - 1));
    });
    return;
  }
  breadcrumb.appendChild(createCrumb(crumbs[0]));
  addSeparator();
  const overflow = document.createElement('details');
  overflow.className = 'breadcrumb-overflow';
  const summary = document.createElement('summary');
  summary.textContent = '…';
  summary.setAttribute('aria-label', '选择上级文件夹');
  overflow.appendChild(summary);
  const menu = document.createElement('div');
  menu.className = 'breadcrumb-menu';
  crumbs.slice(1, -1).forEach(crumb => menu.appendChild(createCrumb(crumb)));
  overflow.appendChild(menu);
  overflow.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      overflow.open = false;
      summary.focus();
    }
  });
  breadcrumb.appendChild(overflow);
  addSeparator();
  breadcrumb.appendChild(createCrumb(crumbs[crumbs.length - 1], true));
}

function getFolderChain(folderId) {
  const chain = [];
  let activeFolder = foldersById.get(String(folderId));

  while (activeFolder) {
    chain.unshift({ id: activeFolder.id, title: activeFolder.title });
    activeFolder = foldersById.get(String(activeFolder.parentId));
  }

  return chain;
}

function navigateToFolder(folderId, { remember = true } = {}) {
  const targetId = folderId === null ? null : String(folderId);
  if (remember && targetId !== currentFolderId) {
    navigationStack.push({ state: captureViewState(), destination: targetId });
    navigationStack = navigationStack.slice(-30);
  } else if (!remember) {
    navigationStack = [];
  }
  currentFolderId = targetId;
  searchScope = 'folder';
  searchInput.value = '';
  toggleClearButton();
  updateView();
  searchInput.focus();
  hideSearchHistory();
}

function handleBack() {
  if (currentFolderId === null) return;
  const previousFolderId = currentFolderId;
  const saved = navigationStack[navigationStack.length - 1];
  if (saved?.destination === currentFolderId
    && (saved.state.folderId === null || foldersById.has(String(saved.state.folderId)))) {
    navigationStack.pop();
    currentFolderId = saved.state.folderId;
    searchInput.value = saved.state.keyword;
    searchScope = saved.state.scope;
    toggleClearButton();
    updateView({ state: saved.state });
    searchInput.focus({ preventScroll: true });
    hideSearchHistory();
    return;
  }
  const folder = foldersById.get(String(currentFolderId));
  navigateToFolder(folder ? folder.parentId : null, { remember: false });
  const previousIndex = [...resultsContainer.querySelectorAll('.bookmark-item')]
    .findIndex(item => item.dataset.itemId === previousFolderId);
  if (previousIndex >= 0) {
    setSelectedIndex(previousIndex);
    scrollToSelected();
  }
}

function enterFolder(folderId) {
  navigateToFolder(folderId);
}

function updateStats(displayedCount, query) {
  if (!query.isEmpty) {
    resultCount.textContent = `${displayedCount} 项`;
  } else if (currentFolderId === null) {
    resultCount.textContent = `${allBookmarks.length} 个书签`;
  } else {
    resultCount.textContent = `${displayedCount} 项`;
  }
}

// ==================== 最近使用 ====================
async function openBookmark(url, bookmark, disposition = 'foreground') {
  if (!isAllowedBookmarkUrl(url)) {
    showError('此书签使用了不受支持的网址协议');
    return;
  }

  const historyPromise = addToRecentBookmarks(bookmark).catch(error => {
    console.error('保存使用记录失败:', error);
  });

  try {
    await openBookmarkTab(url, disposition);
  } catch (error) {
    console.error('打开书签失败:', error);
    showError('无法打开此书签，请检查网址');
  }

  await historyPromise;
}

function openBookmarkTab(url, disposition) {
  return new Promise((resolve, reject) => {
    const callback = () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    };

    try {
      if (disposition === 'current') {
        chrome.tabs.update({ url }, callback);
      } else {
        chrome.tabs.create({ url, active: disposition !== 'background' }, callback);
      }
    } catch (error) {
      reject(error);
    }
  });
}

async function addToRecentBookmarks(bookmark) {
  const previousUsage = usageStats[bookmark.id] || {};
  usageStats[bookmark.id] = {
    count: (Number(previousUsage.count) || 0) + 1,
    lastUsed: Date.now()
  };

  const recentBookmark = {
    id: bookmark.id,
    type: 'bookmark',
    title: bookmark.title,
    url: bookmark.url,
    path: bookmark.path,
    parentId: bookmark.parentId
  };
  recentBookmarks = recentBookmarks.filter(item => item.id !== bookmark.id);
  recentBookmarks.unshift(recentBookmark);
  recentBookmarks = recentBookmarks.slice(0, 4);
  await saveHistory();
  displayRecentBookmarks();
}

function renderQuickBookmarks(container, bookmarks, className) {
  container.innerHTML = '';
  bookmarks.forEach(bookmark => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.title = [bookmark.title, bookmark.url, bookmark.path].filter(Boolean).join('\n');
    button.setAttribute('aria-label', `打开${className === 'pinned-bookmark-item' ? '已固定' : '最近使用的'}书签 ${bookmark.title}，${getDisplayUrl(bookmark.url)}`);
    const domain = getFaviconDomain(bookmark.url);
    const faviconUrl = settings.showFavicon ? getFaviconUrl(bookmark.url, domain) : '';
    const icon = faviconUrl
      ? `<img src="${escapeHtml(faviconUrl)}" class="bookmark-favicon" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-favicon-domain="${escapeHtml(domain)}" alt="">`
      : iconSvg('globe');
    button.innerHTML = `<span class="recent-favicon">${icon}</span><span class="recent-copy"><span class="recent-title">${escapeHtml(bookmark.title)}</span><span class="recent-domain">${escapeHtml(getDisplayUrl(bookmark.url))}</span></span>`;
    button.addEventListener('click', () => openBookmark(bookmark.url, bookmark));
    button.addEventListener('contextmenu', event => {
      event.preventDefault();
      openBookmarkActions(bookmark, { anchor: button });
    });
    button.addEventListener('keydown', event => {
      if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
        event.preventDefault();
        openBookmarkActions(bookmark, { anchor: button });
      }
    });
    if (className === 'pinned-bookmark-item') {
      const row = document.createElement('div');
      row.className = 'pinned-bookmark-row';
      row.dataset.bookmarkId = bookmark.id;
      row.appendChild(button);
      const unpinButton = document.createElement('button');
      unpinButton.type = 'button';
      unpinButton.className = 'unpin-bookmark-button';
      unpinButton.title = `取消固定 ${bookmark.title}`;
      unpinButton.setAttribute('aria-label', `取消固定 ${bookmark.title}`);
      unpinButton.innerHTML = iconSvg('close');
      unpinButton.addEventListener('click', async event => {
        event.stopPropagation();
        if (pinWriteBusy) return;
        const restoreFocus = document.activeElement === unpinButton;
        const index = [...container.querySelectorAll('.unpin-bookmark-button')].indexOf(unpinButton);
        unpinButton.disabled = true;
        await togglePinnedBookmark(bookmark);
        unpinButton.disabled = false;
        if (restoreFocus && (document.activeElement === unpinButton || document.activeElement === document.body)) {
          const remainingButtons = container.querySelectorAll('.unpin-bookmark-button');
          const target = remainingButtons[Math.min(index, remainingButtons.length - 1)] || searchInput;
          target.focus({ preventScroll: true });
          hideSearchHistory();
        }
      });
      row.appendChild(unpinButton);
      container.appendChild(row);
    } else {
      container.appendChild(button);
    }
  });
}

function displayRecentBookmarks() {
  renderQuickBookmarks(recentBookmarksEl, recentBookmarks.slice(0, settings.recentExpanded ? 4 : 2), 'recent-bookmark-item');
  recentCount.textContent = `${recentBookmarks.length} 项`;
  toggleRecentButton.hidden = recentBookmarks.length <= 2;
  toggleRecentButton.textContent = settings.recentExpanded ? '收起' : '展开';
  toggleRecentButton.setAttribute('aria-expanded', String(settings.recentExpanded));
  recentSection.hidden = !(currentFolderId === null && !searchInput.value.trim() && recentBookmarks.length);
}

function displayPinnedBookmarks() {
  const bookmarks = pinnedBookmarkIds.map(id => itemsById.get(String(id))).filter(item => item?.type === 'bookmark');
  renderQuickBookmarks(pinnedBookmarksEl, settings.pinnedExpanded ? bookmarks : bookmarks.slice(0, 2), 'pinned-bookmark-item');
  togglePinnedButton.hidden = bookmarks.length <= 2;
  togglePinnedButton.textContent = settings.pinnedExpanded ? '收起' : `展开 ${bookmarks.length} 项`;
  togglePinnedButton.setAttribute('aria-expanded', String(settings.pinnedExpanded));
  pinnedSection.hidden = !(currentFolderId === null && !searchInput.value.trim() && bookmarks.length);
}

async function togglePinnedBookmark(bookmark) {
  if (pinWriteBusy) return;
  const previous = [...pinnedBookmarkIds];
  const pinned = previous.includes(bookmark.id);
  if (!pinned && previous.length >= 100) {
    showError('最多固定 100 个书签，请先取消固定其他项目');
    return;
  }
  pinWriteBusy = true;
  pinnedBookmarkIds = pinned ? previous.filter(id => id !== bookmark.id) : [...previous, bookmark.id];
  try {
    await saveHistory();
    displayPinnedBookmarks();
    updateView({ preserveContext: true });
    showError(pinned ? '已取消固定' : '书签已固定', 'success');
  } catch (error) {
    pinnedBookmarkIds = previous;
    showError('固定状态未能保存，请重试');
  } finally {
    pinWriteBusy = false;
  }
}

// ==================== 搜索历史 ====================
function recordSearchKeyword({ persist = true } = {}) {
  const keyword = searchInput.value.trim();
  if (!keyword || isCommandMode()) return;

  const history = getCurrentSearchHistory()
    .filter(item => item.toLowerCase() !== keyword.toLowerCase());
  history.unshift(keyword);
  const nextHistory = history.slice(0, 8);
  if (isWebSearchMode()) {
    webSearchHistory = { ...webSearchHistory, [settings.searchMode]: nextHistory };
  } else {
    searchHistory = nextHistory;
  }
  if (persist) {
    saveHistory().catch(error => {
      console.error('保存搜索历史失败:', error);
    });
  }
}

function showSearchHistory() {
  const history = getCurrentSearchHistory();
  if (searchInput.value.trim() || history.length === 0 || !settingsPanel.hidden) return;

  searchHistoryEl.innerHTML = '';
  historySelectedIndex = -1;
  // The same combobox owns both the history popup and the results listbox.
  // Never leave an old result id in aria-activedescendant while history is open.
  searchInput.removeAttribute('aria-activedescendant');

  const label = document.createElement('span');
  label.className = 'history-label';
  label.setAttribute('role', 'presentation');
  label.textContent = '最近搜索';
  searchHistoryEl.appendChild(label);

  history.slice(0, 8).forEach((keyword, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-item';
    button.id = `history-item-${index}`;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.innerHTML = iconSvg('history');

    const text = document.createElement('span');
    text.className = 'history-text';
    text.textContent = keyword;
    button.appendChild(text);

    button.addEventListener('click', () => {
      searchInput.value = keyword;
      toggleClearButton();
      hideSearchHistory();
      updateView();
      searchInput.focus();
    });
    searchHistoryEl.appendChild(button);
  });

  const divider = document.createElement('div');
  divider.className = 'history-divider';
  divider.setAttribute('role', 'presentation');
  searchHistoryEl.appendChild(divider);

  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'history-item clear-history-item';
  clearButton.setAttribute('role', 'option');
  clearButton.setAttribute('aria-selected', 'false');
  clearButton.setAttribute('aria-label', '清空全部搜索模式的历史');
  clearButton.innerHTML = `${iconSvg('trash')}<span>清空全部搜索历史</span>`;
  clearButton.addEventListener('click', clearSearchHistory);
  searchHistoryEl.appendChild(clearButton);

  searchHistoryEl.hidden = false;
  syncSearchExpandedState();
}

function hideSearchHistory() {
  searchHistoryEl.hidden = true;
  historySelectedIndex = -1;
  const selected = resultsSection.hidden ? null : resultsContainer.querySelector('.bookmark-item.selected');
  if (selected) searchInput.setAttribute('aria-activedescendant', selected.id);
  else searchInput.removeAttribute('aria-activedescendant');
  syncSearchExpandedState();
}

function syncSearchExpandedState() {
  searchInput.setAttribute('aria-expanded', String(!resultsSection.hidden || !searchHistoryEl.hidden));
}

function setHistorySelectedIndex(index) {
  const historyItems = searchHistoryEl.querySelectorAll('.history-item:not(.clear-history-item)');
  historySelectedIndex = -1;
  historyItems.forEach(item => {
    item.classList.remove('selected');
    item.setAttribute('aria-selected', 'false');
  });

  if (index >= 0 && index < historyItems.length) {
    historySelectedIndex = index;
    historyItems[index].classList.add('selected');
    historyItems[index].setAttribute('aria-selected', 'true');
    searchInput.setAttribute('aria-activedescendant', historyItems[index].id);
  } else {
    searchInput.removeAttribute('aria-activedescendant');
  }
}

async function clearSearchHistory({ focusConfirm = false } = {}) {
  hideSearchHistory();
  const confirmed = await requestConfirmation({
    title: '清空全部搜索历史？',
    message: '书签、Google 和百度的搜索关键词都会被移除，此操作无法撤销。',
    confirmLabel: '清空',
    focusConfirm
  });
  if (!confirmed) return;

  const previous = { searchHistory, webSearchHistory };
  searchHistory = [];
  webSearchHistory = { google: [], baidu: [] };
  let written;
  try {
    const write = saveHistory();
    written = { searchHistory, webSearchHistory };
    await write;
    hideSearchHistory();
    showError('全部搜索历史已清空', 'success');
  } catch (error) {
    if (!written || (searchHistory === written.searchHistory && webSearchHistory === written.webSearchHistory)) {
      ({ searchHistory, webSearchHistory } = previous);
    }
    console.error('清空搜索历史失败:', error);
    showError('清空失败，请稍后重试');
  }
}

// ==================== 书签操作与编辑 ====================
function openBookmarkActions(bookmark, { anchor = null, clientX = null, clientY = null } = {}) {
  closeBookmarkActions(false);
  closeSearchModeMenu();
  hideSearchHistory();
  activeActionBookmark = bookmark;
  actionMenuLastFocusedElement = anchor || document.activeElement;
  if (actionMenuLastFocusedElement instanceof HTMLElement
    && actionMenuLastFocusedElement.classList.contains('bookmark-action-trigger')) {
    actionMenuLastFocusedElement.setAttribute('aria-expanded', 'true');
  }
  bookmarkActionsTitle.textContent = bookmark.title;
  pinActionLabel.textContent = pinnedBookmarkIds.includes(bookmark.id) ? '取消固定' : '固定书签';
  bookmarkActions.hidden = false;
  bookmarkActions.setAttribute('aria-hidden', 'false');

  const menuRect = bookmarkActions.getBoundingClientRect();
  const viewportPadding = 8;
  let left;
  let top;

  if (anchor) {
    const anchorRect = anchor.getBoundingClientRect();
    left = anchorRect.right - menuRect.width;
    top = anchorRect.bottom + 6;
    if (top + menuRect.height > window.innerHeight - viewportPadding) {
      top = anchorRect.top - menuRect.height - 6;
    }
  } else {
    left = Number.isFinite(clientX) ? clientX : viewportPadding;
    top = Number.isFinite(clientY) ? clientY : viewportPadding;
    if (top + menuRect.height > window.innerHeight - viewportPadding) {
      top -= menuRect.height;
    }
  }

  bookmarkActions.style.left = `${Math.max(viewportPadding, Math.min(left, window.innerWidth - menuRect.width - viewportPadding))}px`;
  bookmarkActions.style.top = `${Math.max(viewportPadding, Math.min(top, window.innerHeight - menuRect.height - viewportPadding))}px`;
  bookmarkActions.querySelector('[role="menuitem"]')?.focus();
}

function closeBookmarkActions(restoreFocus = true) {
  if (bookmarkActions.hidden) return;

  const focusTarget = actionMenuLastFocusedElement;
  if (focusTarget instanceof HTMLElement
    && focusTarget.classList.contains('bookmark-action-trigger')) {
    focusTarget.setAttribute('aria-expanded', 'false');
  }
  bookmarkActions.hidden = true;
  bookmarkActions.setAttribute('aria-hidden', 'true');
  activeActionBookmark = null;
  actionMenuLastFocusedElement = null;

  if (restoreFocus && focusTarget instanceof HTMLElement && document.contains(focusTarget)) {
    focusTarget.focus();
  }
}

async function handleBookmarkAction(event) {
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton || !activeActionBookmark) return;

  const action = actionButton.dataset.action;
  const bookmark = activeActionBookmark;
  const returnFocus = actionMenuLastFocusedElement;
  closeBookmarkActions(false);

  if (action === 'open-background') {
    recordSearchKeyword({ persist: false });
    await openBookmark(bookmark.url, bookmark, 'background');
    if (returnFocus instanceof HTMLElement && document.contains(returnFocus)) {
      returnFocus.focus();
    } else {
      searchInput.focus();
    }
  } else if (action === 'pin') {
    await togglePinnedBookmark(bookmark);
    searchInput.focus({ preventScroll: true });
    hideSearchHistory();
  } else if (action === 'copy-url') {
    try {
      await navigator.clipboard.writeText(bookmark.url);
      showError('网址已复制', 'success');
    } catch (error) {
      showError('未能复制网址，请重试');
    }
    if (returnFocus instanceof HTMLElement && document.contains(returnFocus)) returnFocus.focus();
    else searchInput.focus();
  } else if (action === 'reveal-folder') {
    navigateToFolder(bookmark.parentId);
    updateView({ state: { selectedId: bookmark.id } });
    const index = [...resultsContainer.querySelectorAll('.bookmark-item')]
      .findIndex(element => element.dataset.itemId === bookmark.id);
    if (index >= 0) {
      setSelectedIndex(index);
      scrollToSelected();
    }
  } else if (action === 'edit') {
    openBookmarkEditor(bookmark, returnFocus);
  } else if (action === 'delete') {
    if (returnFocus instanceof HTMLElement && document.contains(returnFocus)) {
      returnFocus.focus();
    }
    await deleteBookmarkWithConfirmation(bookmark);
  }
}

function handleBookmarkActionsKeydown(event) {
  const menuItems = [...bookmarkActions.querySelectorAll('[role="menuitem"]')];
  const currentIndex = menuItems.indexOf(document.activeElement);

  if (event.key === 'Escape') {
    event.preventDefault();
    closeBookmarkActions();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    menuItems[(currentIndex + 1) % menuItems.length]?.focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    menuItems[(currentIndex - 1 + menuItems.length) % menuItems.length]?.focus();
  } else if (event.key === 'Home') {
    event.preventDefault();
    menuItems[0]?.focus();
  } else if (event.key === 'End') {
    event.preventDefault();
    menuItems[menuItems.length - 1]?.focus();
  } else if (event.key === 'Tab') {
    closeBookmarkActions(false);
  }
}

function showContextMenu(event, bookmark) {
  openBookmarkActions(bookmark, {
    clientX: event.clientX,
    clientY: event.clientY
  });
}

function openBookmarkEditor(bookmark, returnFocus = null) {
  editingBookmarkId = bookmark.id;
  bookmarkEditorReturnFocus = returnFocus;
  bookmarkTitleInput.value = bookmark.title;
  bookmarkUrlInput.value = bookmark.url;
  bookmarkEditorError.hidden = true;
  bookmarkEditorError.textContent = '';
  saveBookmarkEditor.disabled = false;
  saveBookmarkEditor.textContent = '保存修改';
  bookmarkEditor.hidden = false;
  bookmarkEditor.setAttribute('aria-hidden', 'false');
  syncModalLayers();

  queueMicrotask(() => {
    bookmarkTitleInput.focus();
    bookmarkTitleInput.select();
  });
}

function closeBookmarkEditorDialog(restoreFocus = true) {
  if (bookmarkEditor.hidden) return;

  const focusTarget = bookmarkEditorReturnFocus;
  bookmarkEditor.hidden = true;
  bookmarkEditor.setAttribute('aria-hidden', 'true');
  editingBookmarkId = null;
  bookmarkEditorReturnFocus = null;
  syncModalLayers();

  if (restoreFocus && focusTarget instanceof HTMLElement && document.contains(focusTarget)) {
    focusTarget.focus();
  } else if (restoreFocus) {
    searchInput.focus();
  }
}

function handleBookmarkEditorKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeBookmarkEditorDialog();
    return;
  }
  trapFocus(event, bookmarkEditor);
}

async function saveBookmarkChanges(event) {
  event.preventDefault();
  const title = bookmarkTitleInput.value.trim();
  const url = bookmarkUrlInput.value.trim();
  if (!title) {
    showBookmarkEditorError('请输入书签名称。');
    bookmarkTitleInput.focus();
    return;
  }
  if (!isAllowedBookmarkUrl(url)) {
    showBookmarkEditorError('请输入受支持的网址，例如 https://example.com。');
    bookmarkUrlInput.focus();
    return;
  }
  saveBookmarkEditor.disabled = true;
  saveBookmarkEditor.textContent = '保存中…';
  let updatedBookmark;
  try {
    updatedBookmark = await updateBookmarkById(editingBookmarkId, { title, url });
  } catch (error) {
    console.error('更新书签失败:', error);
    showBookmarkEditorError('保存失败，请稍后重试。');
    saveBookmarkEditor.disabled = false;
    saveBookmarkEditor.textContent = '保存修改';
    return;
  }

  const item = itemsById.get(String(updatedBookmark.id));
  if (item) Object.assign(item, prepareSearchItem({ ...item, title, url, displayUrl: getDisplayUrl(url) }));
  pruneHistoryAgainstBookmarks();
  closeBookmarkEditorDialog(false);
  updateView({ preserveContext: true });
  searchInput.focus({ preventScroll: true });
  hideSearchHistory();
  await finishBookmarkMutation('书签已更新');
}

async function finishBookmarkMutation(successMessage) {
  const generation = ++bookmarkViewGeneration;
  const [historyResult, reloadResult] = await Promise.allSettled([saveHistory(), loadBookmarks()]);
  if (generation !== bookmarkViewGeneration) return;
  bookmarkLoadFailed = reloadResult.status === 'rejected';
  if (bookmarkLoadFailed) loadErrorMessage.textContent = `${successMessage}，列表暂时无法刷新。`;
  retryLoadButton.disabled = false;
  displayRecentBookmarks();
  displayPinnedBookmarks();
  updateView({ preserveContext: true });
  const warning = historyResult.status === 'rejected' ? '使用记录未能保存'
    : reloadResult.status === 'rejected' ? '可点击重试刷新列表' : '';
  showError(warning ? `${successMessage}，${warning}` : successMessage, warning ? 'error' : 'success');
}

function isAllowedBookmarkUrl(url) {
  try {
    const parsedUrl = new URL(url);
    if (!allowedBookmarkProtocols.has(parsedUrl.protocol)) return false;
    if (['http:', 'https:', 'ftp:'].includes(parsedUrl.protocol) && !parsedUrl.hostname) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function showBookmarkEditorError(message) {
  bookmarkEditorError.textContent = message;
  bookmarkEditorError.hidden = false;
}

function updateBookmarkById(bookmarkId, changes) {
  return new Promise((resolve, reject) => {
    chrome.bookmarks.update(bookmarkId, changes, updatedBookmark => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(updatedBookmark);
      }
    });
  });
}

async function deleteBookmarkWithConfirmation(bookmark) {
  const confirmed = await requestConfirmation({
    title: '删除这个书签？',
    message: `“${bookmark.title}”将从浏览器书签中移除，此操作无法撤销。`,
    confirmLabel: '删除'
  });
  if (!confirmed) return;
  try {
    await removeBookmarkById(bookmark.id);
  } catch (error) {
    console.error('删除书签失败:', error);
    showError('删除失败，请稍后重试');
    return;
  }
  allItems = allItems.filter(item => item.id !== bookmark.id);
  allBookmarks = allBookmarks.filter(item => item.id !== bookmark.id);
  itemsById.delete(bookmark.id);
  const parentKey = bookmark.parentId === null ? '__root__' : String(bookmark.parentId);
  itemsByParentId.set(parentKey, getItemsForParent(bookmark.parentId).filter(item => item.id !== bookmark.id));
  for (const folder of getFolderChain(bookmark.parentId)) {
    const item = foldersById.get(folder.id);
    if (item) item.childCount = Math.max(0, item.childCount - 1);
  }
  pruneHistoryAgainstBookmarks();
  displayRecentBookmarks();
  displayPinnedBookmarks();
  updateView({ preserveContext: true });
  await finishBookmarkMutation('书签已删除');
}

function removeBookmarkById(bookmarkId) {
  return new Promise((resolve, reject) => {
    chrome.bookmarks.remove(bookmarkId, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

// ==================== 快捷键说明 ====================
function openShortcutHelp() {
  if (!shortcutHelp.hidden) return;

  closeBookmarkActions(false);
  closeSearchModeMenu();
  hideSearchHistory();
  shortcutHelpLastFocusedElement = document.activeElement;
  shortcutHelp.hidden = false;
  shortcutHelp.setAttribute('aria-hidden', 'false');
  syncModalLayers();
  shortcutHelpBody.focus();
}

function closeShortcutHelpDialog(restoreFocus = true) {
  if (shortcutHelp.hidden) return;

  const focusTarget = shortcutHelpLastFocusedElement;
  shortcutHelp.hidden = true;
  shortcutHelp.setAttribute('aria-hidden', 'true');
  shortcutHelpLastFocusedElement = null;
  syncModalLayers();

  if (restoreFocus && focusTarget instanceof HTMLElement && document.contains(focusTarget)) {
    focusTarget.focus();
  } else if (restoreFocus) {
    searchInput.focus();
  }
}

function handleShortcutHelpKeydown(event) {
  if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && event.key === '/')) {
    event.preventDefault();
    closeShortcutHelpDialog();
    return;
  }
  trapFocus(event, shortcutHelp);
}

// ==================== 设置面板 ====================
function openSettings() {
  if (!settingsPanel.hidden && !settingsPanel.classList.contains('is-closing')) return;

  const generation = ++settingsAnimationGeneration;
  cancelSettingsAnimations();
  closeBookmarkActions(false);
  closeSearchModeMenu();
  hideSearchHistory();
  lastFocusedElement = document.activeElement;
  settingsPanel.hidden = false;
  settingsPanel.setAttribute('aria-hidden', 'false');
  settingsPanel.classList.remove('is-closing');
  syncModalLayers();
  closeSettings.focus();

  const reducedMotion = reducedMotionQuery.matches;
  settingsPanelAnimation = settingsPanel.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    {
      duration: reducedMotion ? 1 : 180,
      easing: 'ease-out',
      fill: 'both'
    }
  );
  settingsDrawerAnimation = settingsContent.animate(
    reducedMotion
      ? [{ opacity: 0.65 }, { opacity: 1 }]
      : [
          { opacity: 0.35, transform: 'translateX(100%)' },
          { opacity: 1, transform: 'translateX(0)' }
        ],
    {
      duration: reducedMotion ? 1 : 260,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'both'
    }
  );

  Promise.allSettled([
    settingsPanelAnimation.finished,
    settingsDrawerAnimation.finished
  ]).then(() => {
    if (generation === settingsAnimationGeneration && !settingsPanel.classList.contains('is-closing')) {
      cancelSettingsAnimations();
    }
  });
}

function closeSettingsPanel() {
  if (settingsPanel.hidden || settingsPanel.classList.contains('is-closing')) return;

  const generation = ++settingsAnimationGeneration;
  const panelOpacity = getComputedStyle(settingsPanel).opacity;
  const drawerStyles = getComputedStyle(settingsContent);
  const drawerOpacity = drawerStyles.opacity;
  const drawerTransform = drawerStyles.transform === 'none'
    ? 'translateX(0)'
    : drawerStyles.transform;

  cancelSettingsAnimations();
  settingsPanel.classList.add('is-closing');
  const reducedMotion = reducedMotionQuery.matches;
  settingsPanelAnimation = settingsPanel.animate(
    [{ opacity: panelOpacity }, { opacity: 0 }],
    {
      duration: reducedMotion ? 1 : 160,
      easing: 'ease-in',
      fill: 'both'
    }
  );
  settingsDrawerAnimation = settingsContent.animate(
    reducedMotion
      ? [{ opacity: drawerOpacity }, { opacity: 0 }]
      : [
          { opacity: drawerOpacity, transform: drawerTransform },
          { opacity: 0.25, transform: 'translateX(100%)' }
        ],
    {
      duration: reducedMotion ? 1 : 220,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'both'
    }
  );

  Promise.allSettled([
    settingsPanelAnimation.finished,
    settingsDrawerAnimation.finished
  ]).then(() => {
    if (generation === settingsAnimationGeneration) {
      finishClosingSettings();
    }
  });
}

function finishClosingSettings() {
  cancelSettingsAnimations();
  settingsPanel.hidden = true;
  settingsPanel.setAttribute('aria-hidden', 'true');
  settingsPanel.classList.remove('is-closing');
  syncModalLayers();

  if (lastFocusedElement instanceof HTMLElement) {
    lastFocusedElement.focus();
  }
  hideSearchHistory();
}

function cancelSettingsAnimations() {
  settingsPanelAnimation?.cancel();
  settingsDrawerAnimation?.cancel();
  settingsPanelAnimation = null;
  settingsDrawerAnimation = null;
}

function handleSettingsKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeSettingsPanel();
    return;
  }
  trapFocus(event, settingsPanel);
}

function changeThemeMode(event) {
  settings.themeMode = event.target.value;
  applyTheme();
  persistSettings();
}

function changeColorTheme(event) {
  settings.colorTheme = event.target.value;
  applyTheme();
  persistSettings();
}

function applyTheme() {
  const useDarkTheme = settings.themeMode === 'dark'
    || (settings.themeMode === 'system' && systemThemeQuery.matches);

  document.body.classList.toggle('dark-mode', useDarkTheme);
  document.body.dataset.theme = settings.themeMode;
  document.body.dataset.colorTheme = settings.colorTheme;
  const brandNames = { classic: 'A 像素街机', ocean: 'B 液态玻璃', matcha: 'C 黑客终端', mono: 'D 瑞士极简', sunset: '书签 · 藏书票', candy: 'F 软糖乐园' };
  document.querySelector('.brand-name').textContent = brandNames[settings.colorTheme] || '书签';
  document.querySelectorAll('svg[data-icon]').forEach(svg => {
    const markup = iconSvg(svg.dataset.icon);
    svg.innerHTML = markup.slice(markup.indexOf('>') + 1, markup.lastIndexOf('</svg>'));
  });
  document.querySelectorAll('[data-engine-icon]').forEach(element => {
    element.innerHTML = engineIcon(element.dataset.engineIcon);
  });
  // Decorative previews are self-contained and never fetch external assets.
  document.querySelectorAll('.palette-preview').forEach(preview => {
    if (preview.querySelector('svg')) return;
    const palette = preview.closest('[data-palette]').dataset.palette;
    const scenes = {
      classic: '<rect width="160" height="80" fill="#191b31"/><path fill="#33365e" d="M0 60h160v20H0zM110 10h30v50h-30z"/><path fill="#c78039" d="M12 23h6v-6h12v6h6v18h-6v6H18v-6h-6zM142 9h4v4h4v4h-4v4h-4v-4h-4v-4h4z"/><path fill="#5354c8" d="M44 16h58v8H44zM44 29h48v6H44zM12 56h82v4H12z"/><path fill="#f5f7ff" d="M18 26h4v5h-4zM26 26h4v5h-4zM44 40h40v4H44zM12 66h111v3H12z"/><path fill="#ff8278" d="M117 19h16v7h-16zM117 32h10v7h-10z"/>',
      ocean: '<defs><linearGradient id="ocean-glass-preview-bg" x2="1" y2="1"><stop stop-color="#C6DDE1"/><stop offset=".5" stop-color="#ECE8E0"/><stop offset="1" stop-color="#BFCED2"/></linearGradient><linearGradient id="ocean-glass-preview-pane" x2="0" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".5"/><stop offset=".48" stop-color="#FFFFFF" stop-opacity=".16"/><stop offset="1" stop-color="#C4D5D9" stop-opacity=".08"/></linearGradient><linearGradient id="ocean-glass-preview-edge" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity="1"/><stop offset=".48" stop-color="#FFFFFF" stop-opacity=".32"/><stop offset="1" stop-color="#688991" stop-opacity=".42"/></linearGradient><filter id="ocean-glass-preview-blur"><feGaussianBlur stdDeviation="6"/></filter></defs><rect width="160" height="80" fill="url(#ocean-glass-preview-bg)"/><path d="M-12 17C12-8 52-4 58 18c7 25-24 39-70 52Z" fill="#9FC8D0" opacity=".75" filter="url(#ocean-glass-preview-blur)"/><path d="M134-12c31 10 40 40 21 53-18 12-38-3-34-24 2-12 6-22 13-29Z" fill="#E2C09E" opacity=".72" filter="url(#ocean-glass-preview-blur)"/><g fill="url(#ocean-glass-preview-pane)" stroke="url(#ocean-glass-preview-edge)" stroke-width="1"><path d="M11 19Q11 10 22 10h70q12 0 10 10l-2 5q-2 7-13 7H23q-12 0-12-9Z"/><path d="M11 44q0-7 9-7h49q10 0 10 7t-10 7H20q-9 0-9-7Z"/><path d="M11 62q0-7 9-7h61q10 0 10 7t-10 7H20q-9 0-9-7Z"/><path d="M131 8c10 13 16 21 16 31a16 16 0 1 1-32 0c0-10 7-20 16-31Z"/></g><path d="M18 14q23-4 52-1M18 40h35M18 58h43" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="1.4" stroke-linecap="round"/><path d="M124 28q2-7 7-12" stroke="#FFFFFF" stroke-opacity=".88" stroke-width="2" stroke-linecap="round"/><ellipse cx="137" cy="49" rx="5" ry="2" fill="#FFFFFF" opacity=".28"/><circle cx="103" cy="59" r="4" fill="#FFFFFF" fill-opacity=".26" stroke="#FFFFFF" stroke-opacity=".64" stroke-width=".7"/>',
      matcha: '<rect width="160" height="80" fill="#131d18"/><g fill="#86d5a5" font-family="Consolas,monospace" font-size="6"><text x="8" y="12">$ bookmark --search</text><text x="8" y="22">&gt; indexing / bookmarks</text><text x="8" y="32">[OK] 1248 entries loaded</text><text x="8" y="42">0101 1100 1010 0011</text><text x="8" y="52">&gt; find github --all</text><text x="8" y="62">[2] results / ready</text><text x="8" y="72">&gt; _</text></g><path stroke="#23734d" stroke-width=".5" d="M115 7v65m8-65v50m8-40v55m8-65v55m8-30v40"/>',
      mono: '<rect width="160" height="80" fill="#fafbfc"/><path fill="#202327" d="M12 10h51v8H12zM12 27h136v1H12zM12 39h14v12H12zM34 40h52v3H34zM34 47h80v2H34zM12 60h14v12H12zM34 61h65v3H34zM34 68h80v2H34z"/><path fill="#e34d43" d="M133 10h15v8h-15zM6 37h2v17H6z"/>',
      sunset: '<rect width="160" height="80" fill="#faf6ee"/><path stroke="#9b753e" fill="none" stroke-width=".8" d="M4 4h152v72H4zM7 7h146v66H7zM58 23h82m-82 8h70m-70 8h80M18 59h124m-124 6h95"/><circle cx="28" cy="30" r="15" fill="none" stroke="#87364d"/><circle cx="28" cy="30" r="11" fill="none" stroke="#87364d" stroke-dasharray="1 2"/><path stroke="#87364d" fill="none" d="M23 23h10v17l-5-3-5 3z"/><text x="58" y="17" font-family="Georgia,serif" font-size="7" fill="#87364d">EX LIBRIS</text><path stroke="#9b753e" opacity=".2" d="M1 14h158M1 44h158M1 69h158"/>',
      candy: '<defs><linearGradient id="candy-sky" x2="0" y2="1"><stop stop-color="#eee0fa"/><stop offset="1" stop-color="#fbe6ef"/></linearGradient><linearGradient id="candy-bear" x2="0" y2="1"><stop stop-color="#f5ccdf"/><stop offset="1" stop-color="#dba5cc"/></linearGradient></defs><rect width="160" height="80" fill="url(#candy-sky)"/><path d="M15 62a62 62 0 0 1 124 0" stroke="#c6a3e8" stroke-width="5" fill="none" opacity=".5"/><path d="M20 62a57 57 0 0 1 114 0" stroke="#edb6a5" stroke-width="5" fill="none" opacity=".5"/><g fill="#fbf8fd"><ellipse cx="27" cy="26" rx="20" ry="6"/><circle cx="23" cy="22" r="7"/><ellipse cx="132" cy="19" rx="19" ry="6"/><circle cx="128" cy="14" r="8"/></g><g fill="#edb6a5"><ellipse cx="36" cy="71" rx="29" ry="9"/><ellipse cx="119" cy="73" rx="30" ry="10"/></g><ellipse cx="80" cy="72" rx="34" ry="9" fill="#c6a3e8"/><g fill="url(#candy-bear)" stroke="#c994be" stroke-width=".8"><ellipse cx="80" cy="59" rx="18" ry="19"/><circle cx="64" cy="30" r="9"/><circle cx="96" cy="30" r="9"/><rect x="59" y="29" width="42" height="32" rx="15"/><ellipse cx="60" cy="65" rx="9" ry="6"/><ellipse cx="100" cy="65" rx="9" ry="6"/></g><ellipse cx="80" cy="48" rx="9" ry="7" fill="#f9e5ef"/><g fill="#8055a4"><circle cx="70" cy="41" r="1.7"/><circle cx="90" cy="41" r="1.7"/><ellipse cx="80" cy="46" rx="2.3" ry="1.5"/></g><path d="M77 51q3 3 6 0" stroke="#8055a4" fill="none"/><path d="m143 35 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fbf8fd"/>'
    };
    preview.innerHTML = `<svg class="theme-scene" viewBox="0 0 160 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenes[palette]}</svg>`;
  });
  themeModeInputs.forEach(input => {
    input.checked = input.value === settings.themeMode;
  });
  colorThemeInputs.forEach(input => {
    input.checked = input.value === settings.colorTheme;
  });
}

function toggleFavicon() {
  settings.showFavicon = showFaviconToggle.checked;
  persistSettings();
  displayRecentBookmarks();
  displayPinnedBookmarks();
  updateView({ preserveContext: true });
}

function toggleFuzzySearch() {
  settings.fuzzySearch = fuzzySearchToggle.checked;
  persistSettings();
  updateView();
}

async function clearHistory() {
  const confirmed = await requestConfirmation({
    title: '清除全部历史？',
    message: '最近使用的书签，以及书签、Google 和百度的搜索关键词都会被移除，此操作无法撤销。',
    confirmLabel: '全部清除'
  });
  if (!confirmed) return;

  const previous = { recentBookmarks, searchHistory, webSearchHistory, usageStats };
  recentBookmarks = [];
  searchHistory = [];
  webSearchHistory = { google: [], baidu: [] };
  usageStats = {};
  let written;
  try {
    const write = saveHistory();
    written = { recentBookmarks, searchHistory, webSearchHistory, usageStats };
    await write;
    displayRecentBookmarks();
    updateView();
    showError('历史记录已清除', 'success');
  } catch (error) {
    if (!written || (recentBookmarks === written.recentBookmarks && searchHistory === written.searchHistory
      && webSearchHistory === written.webSearchHistory && usageStats === written.usageStats)) {
      ({ recentBookmarks, searchHistory, webSearchHistory, usageStats } = previous);
    }
    console.error('清除历史记录失败:', error);
    showError('清除失败，请稍后重试');
  }
}

// ==================== 设置与历史存储 ====================
async function loadSettings() {
  const result = await storageAdapter.getSettings();
  const saved = result.settings && typeof result.settings === 'object' ? result.settings : {};
  settings.themeMode = ['system', 'light', 'dark'].includes(saved.themeMode)
    ? saved.themeMode : typeof saved.darkMode === 'boolean' ? (saved.darkMode ? 'dark' : 'light') : 'system';
  settings.colorTheme = ['classic', 'candy', 'ocean', 'matcha', 'sunset', 'mono'].includes(saved.colorTheme)
    ? saved.colorTheme : 'classic';
  for (const key of ['showFavicon', 'fuzzySearch', 'recentExpanded', 'pinnedExpanded']) {
    if (typeof saved[key] === 'boolean') settings[key] = saved[key];
  }
  settings.searchMode = normalizeSearchMode(saved.searchMode);
  syncSearchModeUI();
  showFaviconToggle.checked = settings.showFavicon;
  fuzzySearchToggle.checked = settings.fuzzySearch;
  applyTheme();
}

function saveSettings() {
  return storageAdapter.saveSettings({ settings: { ...settings } });
}

function persistSettings() {
  if (!storageReady) return;
  saveSettings().catch(error => {
    console.error('保存设置失败:', error);
    showError('设置未能保存，请稍后重试');
  });
}

async function loadHistory() {
  const result = await storageAdapter.getHistory();
  recentBookmarks = sanitizeRecentBookmarks(result.recentBookmarks);
  searchHistory = sanitizeSearchHistory(result.searchHistory);
  webSearchHistory = sanitizeWebSearchHistory(result.webSearchHistory);
  usageStats = sanitizeUsageStats(result.usageStats);
  pinnedBookmarkIds = sanitizePinnedBookmarkIds(result.pinnedBookmarkIds);
}

function sanitizePinnedBookmarkIds(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter(id => typeof id === 'string' || typeof id === 'number').map(String))].slice(0, 100)
    : [];
}

function sanitizeRecentBookmarks(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => item && (typeof item.id === 'string' || typeof item.id === 'number'))
    .map(item => ({
      id: String(item.id),
      type: 'bookmark',
      title: String(item.title || '').slice(0, 255),
      url: String(item.url || '').slice(0, 4096),
      path: String(item.path || '根目录').slice(0, 2048),
      parentId: item.parentId === null || item.parentId === undefined ? null : String(item.parentId)
    }))
    .filter(item => item.title && item.url && isAllowedBookmarkUrl(item.url))
    .slice(0, 4);
}

function sanitizeSearchHistory(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value
    .map(item => String(item || '').trim().slice(0, 200))
    .filter(item => {
      const key = item.toLocaleLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

function sanitizeWebSearchHistory(value) {
  const history = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    google: sanitizeSearchHistory(history.google),
    baidu: sanitizeSearchHistory(history.baidu)
  };
}

function sanitizeUsageStats(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(([id, usage]) => {
        if (!id || !usage || typeof usage !== 'object') return false;
        const count = Number(usage.count);
        const lastUsed = Number(usage.lastUsed);
        return Number.isFinite(count) && count >= 0 && Number.isFinite(lastUsed) && lastUsed >= 0;
      })
      .map(([id, usage]) => [String(id), {
        count: Math.min(1000000, Math.floor(Number(usage.count))),
        lastUsed: Math.min(Date.now(), Number(usage.lastUsed))
      }])
      .sort((first, second) => second[1].lastUsed - first[1].lastUsed)
      .slice(0, 250)
  );
}

function saveHistory() {
  if (!storageReady) return Promise.resolve();
  recentBookmarks = sanitizeRecentBookmarks(recentBookmarks);
  searchHistory = sanitizeSearchHistory(searchHistory);
  webSearchHistory = sanitizeWebSearchHistory(webSearchHistory);
  usageStats = sanitizeUsageStats(usageStats);
  pinnedBookmarkIds = sanitizePinnedBookmarkIds(pinnedBookmarkIds);
  return storageAdapter.saveHistory({
    recentBookmarks: recentBookmarks.map(item => ({ ...item })),
    searchHistory: [...searchHistory],
    webSearchHistory: {
      google: [...webSearchHistory.google],
      baidu: [...webSearchHistory.baidu]
    },
    usageStats: Object.fromEntries(Object.entries(usageStats).map(([id, usage]) => [id, { ...usage }])),
    pinnedBookmarkIds: [...pinnedBookmarkIds]
  });
}

// ==================== UI 辅助函数 ====================
function showLoading(show) {
  loadingState.hidden = !show;
  contentArea.setAttribute('aria-busy', String(show));

  if (show) {
    recentSection.hidden = true;
    pinnedSection.hidden = true;
    resultsSection.hidden = true;
    emptyState.hidden = true;
    loadErrorState.hidden = true;
  }
}

function showError(message, type = 'error') {
  clearTimeout(toastTimeout);
  errorToast.textContent = message;
  errorToast.classList.toggle('success', type === 'success');
  errorToast.hidden = false;

  toastTimeout = setTimeout(() => {
    errorToast.hidden = true;
  }, 2600);
}

// ==================== 自定义确认对话框 ====================
function requestConfirmation({ title, message, confirmLabel = '确认', focusConfirm = false }) {
  closeSearchModeMenu();
  if (confirmResolver) {
    closeConfirmation(false);
  }

  confirmLastFocusedElement = document.activeElement;
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmActionButton.textContent = confirmLabel;
  confirmDialog.hidden = false;
  confirmDialog.setAttribute('aria-hidden', 'false');
  syncModalLayers();
  (focusConfirm ? confirmActionButton : confirmCancelButton).focus();

  return new Promise(resolve => {
    confirmResolver = resolve;
  });
}

function closeConfirmation(confirmed) {
  if (confirmDialog.hidden) return;

  confirmDialog.hidden = true;
  confirmDialog.setAttribute('aria-hidden', 'true');
  syncModalLayers();

  const resolve = confirmResolver;
  const focusTarget = confirmLastFocusedElement;
  confirmResolver = null;
  confirmLastFocusedElement = null;

  if (resolve) {
    resolve(confirmed);
  }

  queueMicrotask(() => {
    const targetIsVisible = focusTarget instanceof HTMLElement
      && document.contains(focusTarget)
      && !focusTarget.closest('[hidden]');
    (targetIsVisible ? focusTarget : searchInput).focus();
  });
}

function handleConfirmationKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeConfirmation(false);
    return;
  }
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
  trapFocus(event, confirmDialog);
}

function syncModalLayers() {
  const layers = [bookmarkEditor, confirmDialog, shortcutHelp, settingsPanel];
  const active = layers.find(layer => !layer.hidden);
  for (const layer of [document.querySelector('.container'), ...layers]) {
    if (layer) layer.inert = Boolean(active && layer !== active);
  }
}
