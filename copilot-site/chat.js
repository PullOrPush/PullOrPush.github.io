// When deploying the frontend separately on GitHub Pages, set this to the HTTPS backend origin.
const apiOrigin = location.origin;
const element = id => document.getElementById(id);
let sessionKey = '';
let popup;
let loginTimer;
let generation = 0;
function showSession(key) {
  generation++;
  sessionKey = key;
  element('login').hidden = Boolean(key);
  element('logout').hidden = !key;
  element('question-form').hidden = !key;
  element('thread').replaceChildren();
  element('send').disabled = false;
}
element('login').onclick = () => {
  if (!/^https?:/.test(location.protocol)) {
    element('status').textContent = '请通过已部署的网站或本地服务使用 GitHub 授权。';
    return;
  }
  popup = window.open(apiOrigin + '/auth/start', 'repository-copilot', 'popup,width=620,height=720');
  element('status').textContent = popup ? '请在 GitHub 窗口完成授权。' : '请允许此网站打开授权窗口。';
  clearInterval(loginTimer);
  if (popup) loginTimer = setInterval(() => {
    if (popup.closed) {
      clearInterval(loginTimer);
      if (!sessionKey) element('status').textContent = '授权窗口已关闭，可以重新登录。';
    }
  }, 500);
};
window.addEventListener('message', event => {
  if (event.origin !== apiOrigin || event.source !== popup || event.data?.type !== 'repo-login') return;
  clearInterval(loginTimer);
  popup.close();
  popup = null;
  if (event.data.key) showSession(event.data.key);
  element('status').textContent = event.data.key ? '已连接，可以提问。' : '授权未完成，请重试。';
});
async function post(path, body) {
  return fetch(apiOrigin + path, {method:'POST', headers:{Authorization:'Bearer ' + sessionKey,'Content-Type':'application/json'},body:JSON.stringify(body)});
}
element('logout').onclick = async () => {
  try {
    const response = await post('/api/logout', {});
    if (!response.ok && response.status !== 401) throw Error();
    showSession('');
    element('status').textContent = '已退出。';
  } catch { element('status').textContent = '未能退出，请重试。'; }
};
element('question-form').onsubmit = async event => {
  event.preventDefault();
  const question = element('question').value.trim();
  if (!question || element('send').disabled) return;
  const active = generation;
  element('send').disabled = true;
  element('status').textContent = '正在查阅仓库并生成回答…';
  try {
    const response = await post('/api/ask', {question});
    const data = await response.json();
    if (generation !== active) return;
    if (response.status === 401) showSession('');
    if (!response.ok) throw Error(data.message || '暂时无法回答，请重试。');
    const article = document.createElement('article');
    const title = document.createElement('strong');
    title.textContent = question;
    article.append(title, document.createTextNode('\n' + data.answer + '\n\n参考原文\n'));
    for (const source of data.sources) {
      const link = document.createElement('a');
      link.href = source.url;
      link.textContent = source.label;
      article.append(link, document.createTextNode('\n'));
    }
    element('thread').append(article);
    element('question').value = '';
    element('status').textContent = '';
  } catch (error) {
    if (active === generation || !sessionKey) element('status').textContent = error.message;
  } finally { if (active === generation) element('send').disabled = false; }
};
