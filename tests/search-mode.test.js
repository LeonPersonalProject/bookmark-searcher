const test = require('node:test');
const assert = require('node:assert/strict');
const { createPopup } = require('./helpers/popup.js');

const settle = () => new Promise(resolve => setImmediate(resolve));
const plain = value => JSON.parse(JSON.stringify(value));

function historyTexts(popup) {
  popup.run('hideSearchHistory(); showSearchHistory();');
  return popup.elements.get('searchHistory').querySelectorAll('.history-text')
    .map(item => item.textContent);
}

test('模式菜单支持键盘导航、选择和无障碍状态', async () => {
  const popup = createPopup();
  const button = popup.elements.get('searchModeButton');
  const menu = popup.elements.get('searchModeMenu');
  const options = menu.querySelectorAll('[data-search-mode]');

  button.dispatch('keydown', { key: 'ArrowDown' });
  assert.equal(menu.hidden, false);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(popup.document.activeElement, options[0]);
  options[0].dispatch('keydown', { key: 'ArrowDown' });
  assert.equal(popup.document.activeElement, options[1]);
  options[1].dispatch('keydown', { key: 'Escape' });
  assert.equal(menu.hidden, true);
  assert.equal(popup.document.activeElement, button);

  popup.input.value = '保留关键词';
  popup.input.setSelectionRange(2, 4);
  button.click();
  options[1].click();
  assert.equal(popup.run('settings.searchMode'), 'google');
  assert.equal(popup.input.value, '保留关键词');
  assert.equal(popup.input.selectionStart, 2);
  assert.equal(popup.input.selectionEnd, 4);
  assert.equal(popup.document.activeElement, popup.input);
  assert.equal(options[1].getAttribute('aria-checked'), 'true');
  assert.equal(options[0].getAttribute('aria-checked'), 'false');
  await settle();
  assert.equal(popup.settingsWrites.length, 1);
  assert.equal(popup.settingsWrites[0].settings.searchMode, 'google');
});

test('Alt+1/2/3 可从命令文本直接切换并只在变化时保存', async () => {
  const popup = createPopup();
  popup.type('/theme dark');
  const event = popup.key('2', { altKey: true });
  assert.equal(event.defaultPrevented, true);
  assert.equal(popup.run('settings.searchMode'), 'google');
  assert.equal(popup.run('settings.themeMode'), 'system');
  assert.equal(popup.input.value, '/theme dark');
  await settle();
  assert.equal(popup.settingsWrites.length, 1);

  popup.key('2', { altKey: true });
  assert.equal(popup.settingsWrites.length, 1);
  popup.key('3', { altKey: true });
  assert.equal(popup.run('settings.searchMode'), 'baidu');
  popup.key('1', { altKey: true });
  assert.equal(popup.run('settings.searchMode'), 'bookmark');
  assert.equal(popup.run('isCommandMode()'), true);
  await settle();
  assert.equal(popup.settingsWrites.length, 3);
});

test('Google 与百度支持新标签页、后台和当前页搜索', async () => {
  const popup = createPopup();
  popup.setMode('google');
  const keyword = 'Chrome 扩展 & + ? # % /';

  popup.type(keyword);
  popup.key('Enter');
  await settle();
  assert.deepEqual(plain(popup.tabCalls[0]), {
    method: 'create',
    options: { url: 'https://www.google.com/search?q=Chrome+%E6%89%A9%E5%B1%95+%26+%2B+%3F+%23+%25+%2F', active: true }
  });

  popup.key('Enter', { ctrlKey: true });
  await settle();
  assert.equal(popup.tabCalls[1].method, 'create');
  assert.equal(popup.tabCalls[1].options.active, false);
  popup.key('Enter', { metaKey: true });
  await settle();
  assert.equal(popup.tabCalls[2].options.active, false);
  popup.key('Enter', { shiftKey: true });
  await settle();
  assert.equal(popup.tabCalls[3].method, 'update');
  assert.equal(new URL(popup.tabCalls[3].options.url).searchParams.get('q'), keyword);

  popup.setMode('baidu');
  popup.type('百度搜索词');
  popup.key('Enter');
  await settle();
  const baidu = new URL(popup.tabCalls[4].options.url);
  assert.equal(baidu.origin, 'https://www.baidu.com');
  assert.equal(baidu.pathname, '/s');
  assert.equal(baidu.searchParams.get('wd'), '百度搜索词');
  assert.equal(popup.tabCalls[4].options.active, true);
  assert.equal(popup.opened.length, 0);
});

test('点击网页搜索动作与 Enter 等效并显示最新关键词', async () => {
  const popup = createPopup();
  popup.setMode('google');
  popup.type('设计稿 <实现>');
  popup.flush();
  const rows = popup.rows();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].dataset.itemType, 'web-search');
  assert.equal(rows[0].getAttribute('aria-selected'), 'true');
  assert.match(rows[0].innerHTML, /设计稿 &lt;实现&gt;/);
  assert.equal(popup.elements.get('resultsTitle').textContent, 'Google 搜索');
  assert.equal(popup.elements.get('enterActionLabel').textContent, '搜索');

  rows[0].click();
  await settle();
  assert.equal(new URL(popup.tabCalls[0].options.url).searchParams.get('q'), '设计稿 <实现>');
  assert.equal(popup.tabCalls[0].options.active, true);
});

test('空关键词和输入法确认不会触发网页搜索', async () => {
  const popup = createPopup();
  popup.setMode('google');
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, 0);
  assert.equal(popup.elements.get('errorToast').textContent, '请输入搜索内容');

  popup.type('中文');
  popup.input.dispatch('compositionstart');
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, 0);
  popup.input.dispatch('compositionend');
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, 1);
  assert.equal(new URL(popup.tabCalls[0].options.url).searchParams.get('q'), '中文');
});

test('网页模式把命令和双斜杠都作为原始关键词', async () => {
  const popup = createPopup();
  popup.setMode('google');
  for (const keyword of ['/theme dark', '/clear', '//Atlas']) {
    popup.type(keyword);
    popup.key('Enter');
    await settle();
    const call = popup.tabCalls.at(-1);
    assert.equal(new URL(call.options.url).searchParams.get('q'), keyword);
    assert.equal(popup.run('settings.themeMode'), 'system');
    assert.equal(popup.run('commandOptions.length'), 0);
    assert.equal(popup.elements.get('confirmDialog').hidden, true);
    assert.equal(popup.elements.get('shortcutHelp').hidden, true);
  }
});

test('三种模式独立保存和重放最近搜索', async () => {
  const popup = createPopup();
  popup.run(`searchHistory = ['Book'];
    webSearchHistory = { google: ['Google'], baidu: ['Baidu'] };`);
  popup.setMode('google');
  assert.deepEqual(historyTexts(popup), ['Google']);
  popup.setMode('baidu');
  assert.deepEqual(historyTexts(popup), ['Baidu']);
  popup.setMode('bookmark');
  assert.deepEqual(historyTexts(popup), ['Book']);

  popup.setMode('baidu');
  popup.type('新 & 词');
  popup.key('Enter');
  await settle();
  assert.equal(popup.run('webSearchHistory.google[0]'), 'Google');
  assert.equal(popup.run('webSearchHistory.baidu[0]'), '新 & 词');
  assert.equal(popup.run('searchHistory[0]'), 'Book');
  assert.deepEqual(plain(popup.historyWrites.at(-1).webSearchHistory), {
    google: ['Google'], baidu: ['新 & 词', 'Baidu']
  });

  const tabCount = popup.tabCalls.length;
  popup.run('clearSearch(); hideSearchHistory(); showSearchHistory();');
  popup.key('ArrowDown');
  popup.key('Enter');
  assert.equal(popup.input.value, '新 & 词');
  assert.equal(popup.tabCalls.length, tabCount);
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, tabCount + 1);
});

test('清空搜索历史同时清除三种模式并保存完整快照', async () => {
  const popup = createPopup();
  popup.run(`searchHistory = ['Book'];
    webSearchHistory = { google: ['Google'], baidu: ['Baidu'] };`);
  const pending = popup.run('clearSearchHistory()');
  popup.run('closeConfirmation(true)');
  await pending;
  assert.equal(popup.run('searchHistory.length'), 0);
  assert.equal(popup.run('webSearchHistory.google.length'), 0);
  assert.equal(popup.run('webSearchHistory.baidu.length'), 0);
  assert.deepEqual(plain(popup.historyWrites.at(-1).webSearchHistory), { google: [], baidu: [] });
  assert.match(popup.elements.get('confirmMessage').textContent, /书签、Google 和百度/);
});

test('加载偏好时恢复合法模式并清洗独立历史', async () => {
  const popup = createPopup();
  popup.run('applyTheme = () => {};');
  await popup.run(`storageAdapter.getSettings = async () => ({ settings: { searchMode: 'baidu' } });
    loadSettings()`);
  assert.equal(popup.run('settings.searchMode'), 'baidu');
  assert.equal(popup.elements.get('searchModeLabel').textContent, '百度');
  await popup.run(`storageAdapter.getSettings = async () => ({ settings: { searchMode: 'invalid' } });
    loadSettings()`);
  assert.equal(popup.run('settings.searchMode'), 'bookmark');

  await popup.run(`storageAdapter.getHistory = async () => ({
    searchHistory: ['Book'],
    webSearchHistory: { google: [' G ', 'g', 'New'], baidu: 'invalid' }
  }); loadHistory()`);
  assert.equal(popup.run('searchHistory[0]'), 'Book');
  assert.equal(popup.run('webSearchHistory.google.join(",")'), 'G,New');
  assert.equal(popup.run('webSearchHistory.baidu.length'), 0);
});

test('网页模式不会把快捷键或 Enter 落到旧书签结果', async () => {
  const popup = createPopup();
  popup.type('Atlas');
  popup.flush();
  assert.equal(popup.rows().length, 2);
  assert.equal(popup.run('selectedIndex'), 0);
  popup.setMode('google');
  assert.equal(popup.rows().length, 1);
  assert.equal(popup.rows()[0].dataset.itemType, 'web-search');

  popup.key('F2');
  popup.key('Delete');
  assert.equal(popup.elements.get('bookmarkEditor').hidden, true);
  assert.equal(popup.elements.get('confirmDialog').hidden, true);
  popup.key('Enter');
  await settle();
  assert.equal(popup.opened.length, 0);
  assert.equal(new URL(popup.tabCalls[0].options.url).searchParams.get('q'), 'Atlas');
});

test('菜单按钮和选项的原生 Enter/Space/Tab 事件不会执行旧命令', () => {
  const popup = createPopup();
  const button = popup.elements.get('searchModeButton');
  const menu = popup.elements.get('searchModeMenu');
  const options = menu.querySelectorAll('[data-search-mode]');
  const activate = (element, key = 'Enter') => {
    const keydown = element.dispatch('keydown', { key, detail: 0 });
    if (!keydown.defaultPrevented) element.dispatch('click', { detail: 0 });
  };

  popup.type('/theme dark');
  activate(button);
  assert.equal(menu.hidden, false);
  assert.equal(popup.document.activeElement, options[0]);
  assert.equal(popup.run('settings.themeMode'), 'system');
  assert.equal(popup.input.value, '/theme dark');
  options[0].dispatch('keydown', { key: 'ArrowDown' });
  activate(options[1]);
  assert.equal(popup.run('settings.searchMode'), 'google');
  assert.equal(popup.input.value, '/theme dark');
  assert.equal(popup.run('settings.themeMode'), 'system');

  popup.setMode('bookmark');
  activate(button, ' ');
  assert.equal(menu.hidden, false);
  assert.equal(popup.document.activeElement, options[0]);
  const tab = options[0].dispatch('keydown', { key: 'Tab' });
  assert.equal(tab.defaultPrevented, false);
  assert.equal(menu.hidden, true);
  assert.equal(popup.input.value, '/theme dark');
});

test('初始化水合完成前禁止切换、网页搜索和快照写入', async () => {
  const popup = createPopup();
  popup.run('storageReady = false; searchModeButton.disabled = true;');
  popup.key('2', { altKey: true });
  popup.setMode('google');
  popup.run('persistSettings(); saveHistory();');
  await settle();
  assert.equal(popup.run('settings.searchMode'), 'bookmark');
  assert.equal(popup.settingsWrites.length, 0);
  assert.equal(popup.historyWrites.length, 0);

  popup.run('settings.searchMode = "google"; syncSearchModeUI(); updateView();');
  popup.type('过早搜索');
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, 0);
  assert.equal(popup.historyWrites.length, 0);

  popup.run('storageReady = true; searchModeButton.disabled = false;');
  popup.setMode('baidu');
  popup.key('Enter');
  await settle();
  assert.equal(popup.tabCalls.length, 1);
  assert.equal(popup.settingsWrites.length, 1);
  assert.equal(popup.historyWrites.length, 1);
});

test('网页模式空输入 Esc 不改变隐藏的书签目录', () => {
  const popup = createPopup([
    { id: 'folder', type: 'folder', title: 'Work', childCount: 1 },
    { id: 'child', title: 'Child', url: 'https://child.example/', parentId: 'folder' }
  ]);
  popup.run("navigateToFolder('folder')");
  popup.setMode('google');
  popup.key('Escape');
  assert.equal(popup.run('currentFolderId'), 'folder');
  assert.equal(popup.input.value, '');
});

test('书签加载失败状态在模式往返后恢复', () => {
  for (const items of [[], [{ id: '1', title: 'Cached', url: 'https://cached.example/' }]]) {
    const popup = createPopup(items);
    popup.run(`bookmarkLoadFailed = true;
      loadErrorMessage.textContent = '暂时无法读取书签，请重试。';`);
    popup.setMode('google');
    assert.equal(popup.elements.get('loadErrorState').hidden, true);
    popup.setMode('bookmark');
    assert.equal(popup.elements.get('loadErrorState').hidden, false);
    assert.equal(popup.elements.get('emptyState').hidden, true);
    assert.equal(popup.elements.get('resultsSection').hidden, items.length === 0);
  }
});

test('清空写入失败不会覆盖等待期间产生的新历史', async () => {
  for (const method of ['clearSearchHistory', 'clearHistory']) {
    const popup = createPopup();
    popup.run(`searchHistory = ['Old'];
      webSearchHistory = { google: ['Before'], baidu: [] };
      let controlledWrites = [];
      storageAdapter.saveHistory = snapshot => new Promise((resolve, reject) => {
        controlledWrites.push({ snapshot, resolve, reject });
      });`);
    const clearing = popup.run(`${method}()`);
    popup.run('closeConfirmation(true)');
    await settle();
    assert.equal(popup.run('controlledWrites.length'), 1);

    popup.setMode('google');
    popup.type('New');
    popup.key('Enter');
    await settle();
    assert.equal(popup.run('controlledWrites.length'), 2);
    popup.run(`controlledWrites[0].reject(new Error('first write failed'));
      controlledWrites[1].resolve();`);
    await clearing;
    await settle();
    assert.equal(popup.run('searchHistory.length'), 0);
    assert.equal(popup.run('webSearchHistory.google[0]'), 'New');
    assert.equal(popup.run('webSearchHistory.google.includes("Old")'), false);
    assert.deepEqual(plain(popup.run('controlledWrites[1].snapshot.webSearchHistory')), {
      google: ['New'], baidu: []
    });
  }
});

test('编辑或删除后的刷新结果同步书签加载失败状态', async () => {
  const popup = createPopup();
  popup.run(`saveHistory = () => Promise.resolve();
    loadBookmarks = () => Promise.reject(new Error('refresh failed'));`);
  await popup.run("finishBookmarkMutation('书签已更新')");
  assert.equal(popup.run('bookmarkLoadFailed'), true);
  assert.equal(popup.elements.get('loadErrorState').hidden, false);
  popup.setMode('google');
  popup.setMode('bookmark');
  assert.equal(popup.elements.get('loadErrorState').hidden, false);

  popup.run('loadBookmarks = () => Promise.resolve();');
  await popup.run("finishBookmarkMutation('书签已更新')");
  assert.equal(popup.run('bookmarkLoadFailed'), false);
  assert.equal(popup.elements.get('loadErrorState').hidden, true);
});

test('防抖期间切换模式不会重新渲染旧书签或命令界面', () => {
  const popup = createPopup();
  popup.type('Atlas');
  popup.setMode('google');
  popup.flush();
  assert.equal(popup.run('settings.searchMode'), 'google');
  assert.equal(popup.rows().length, 1);
  assert.equal(popup.rows()[0].dataset.itemType, 'web-search');
  assert.equal(popup.elements.get('resultsTitle').textContent, 'Google 搜索');
  assert.equal(popup.elements.get('breadcrumb').hidden, true);
  assert.equal(popup.elements.get('webContextLabel').hidden, false);
});
