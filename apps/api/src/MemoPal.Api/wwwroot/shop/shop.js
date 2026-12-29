import { login, request, redirect, signOut } from './api.js';
const $ = id => document.getElementById(id);
const args = new URLSearchParams(location.search);
let zh = sessionStorage.shopLang ? sessionStorage.shopLang === 'zh' : navigator.language.startsWith('zh');
const t = (cn,en) => zh ? cn : en;
const path = '/billing/web';
let catalog, balance, busy = false, state = args.has('cancelled') ? 'cancelled' : '';
const order = args.get('order');
function render() {
  const signed = !!sessionStorage.shopToken;
  document.documentElement.lang = zh ? 'zh-Hans' : 'en';
  $('login').hidden = signed;
  $('shop').hidden = !signed;
  $('manage').hidden = !catalog?.manage;
  const copy = {
    mode:!catalog ? 'Stripe' : catalog.liveMode ? t('Stripe · 正式付款','Stripe · Live') : t('Stripe · 沙盒','Stripe · Sandbox'),
    language:t('English','中文'), heading:t('选择你的学习方式','Make learning yours'),
    intro:t('订阅 Premium 解锁会员权益，或单独购买 AI 积分。','Unlock Premium benefits or buy AI credits separately.'),
    footer:catalog && !catalog.liveMode ? t('沙盒测试 · 请使用测试卡','Sandbox · Use test cards only') : t('安全付款由 Stripe 处理。','Secure payments are processed by Stripe.'),
    emailLabel:t('MemoPal 邮箱','MemoPal email'), passwordLabel:t('密码','Password'),
    submit:t('登录并查看方案','Sign in to view offers'), logout:t('退出','Sign out'),
    manage:t('管理订阅和账单','Manage billing'), refresh:t('刷新状态','Refresh status'),
    identity:(sessionStorage.shopAccount || '') + (balance ? ' · ' + balance.available + t(' 积分',' credits') : '')
  };
  for (const [id,value] of Object.entries(copy)) $(id).textContent = value;
  const portalReturn = args.get('portal') === 'return';
  // App checkout has no website session. Only the app can verify the order.
  if (!signed && (portalReturn || ((order || args.has('cancelled')) && (/Android/i.test(navigator.userAgent) || ['localhost', '127.0.0.1'].includes(location.hostname))))) {
    $('login').hidden = true;
    $('heading').textContent = t('返回 MemoPal', 'Back to MemoPal');
    $('intro').textContent = portalReturn ? t('回到应用查看订阅状态。', 'Return to the app to check your subscription.') : order
      ? t('回到应用，自动确认付款并刷新权益。', 'Return to the app to verify payment and refresh your account.')
      : t('已离开结账页面。', 'You left checkout.');
    const back = document.createElement('button');
    back.className = 'primary';
    back.textContent = t('打开 MemoPal', 'Open MemoPal');
    const page = portalReturn ? 'premium' : 'ai-credits';
    back.onclick = () => location.assign(/Android/i.test(navigator.userAgent)
      ? 'intent://' + page + '#Intent;scheme=memopal-v2;package=com.memopal.v2;end'
      : 'memopal-v2://' + page);
    $('notice').hidden = false;
    $('notice').replaceChildren(back);
    return;
  }
  const messages = {
    paid:t('付款已确认，权益已更新。','Payment confirmed. Your account is updated.'),
    pending:t('付款确认中，请稍后刷新。','Payment pending. Refresh shortly.'),
    partial:t('已部分退款，账户已更新。','Partial refund processed. Your account is updated.'),
    payment_failed:t('续订失败，请在管理账单中更新付款方式。','Renewal failed. Update your payment method in Manage billing.'),
    open:t('付款尚未完成。','Checkout is still open.'), cancelled:t('已离开结账页面。','You left checkout.'),
    disputed:t('该笔付款存在争议，相关权益已暂停。','Benefits from this payment are on hold due to a dispute.'),
    refunded:t('已退款。','Refunded.'), expired:t('订单已失效，请重新选择。','Checkout expired. Choose again.'),
    '401':t('请检查邮箱和密码，或重新登录。','Check your details and sign in again.'),
    '403':t('此账号不能购买。','Purchases unavailable for this account.'),
    '404':t('此账号没有对应订单。','Order not found on this account.'),
    '409':t('已有订阅或待处理的订单，请刷新后查看。','Existing subscription or checkout. Refresh to check.'),
    '503':t('网页结账目前不可用，请稍后再试。','Web checkout is unavailable right now. Please try again later.'),
    checkout_disabled:t('网页购买目前已暂停；已有订阅仍可在下方管理。','Web purchases are paused. Existing subscribers can still manage billing below.'),
    no_offers:t('目前没有可购买的方案。','There are no offers available right now.'),
    error:t('暂时无法连接商店，请稍后重试。','Shop unavailable. Please try again.')
  };
  $('notice').hidden = !busy && !state;
  $('notice').textContent = busy ? t('处理中…','Working…') : messages[state] || messages.error;
  $('offers').replaceChildren();
  if (catalog) for (const recurring of [true,false]) {
    const offers = catalog.offers.filter(x => !!x.interval === recurring);
    if (!offers.length) continue;
    const title = document.createElement('h2');
    title.textContent = recurring ? 'Premium' : t('AI 积分','AI credits');
    const note = document.createElement('p');
    note.textContent = recurring ? catalog.premium ? t('会员已生效','Premium active') :
      catalog.disputed ? messages.disputed :
      catalog.paymentFailed ? t('续订失败。请在管理订阅和账单中补款，成功后自动恢复。','Renewal failed. Pay the outstanding invoice in Manage billing to restore Premium.') :
      t('自动续订，可随时取消。','Renews automatically. Cancel anytime.') :
      t('一次购买，不会自动扣款。','One-time purchase. No recurring charge.');
    const grid = document.createElement('div');
    grid.className = 'grid';
    $('offers').append(title,note,grid);
    if (recurring && (catalog.premium || catalog.paymentFailed || catalog.disputed)) continue;
    for (const offer of offers) {
      const card = document.createElement('article'), label = document.createElement('strong'), button = document.createElement('button');
      const name = (zh && offer.titleZh) || offer.title;
      const detail = recurring ? offer.interval === 'year' ? t('每年','Yearly') : t('每月','Monthly') : offer.credits + t(' 积分',' credits');
      label.textContent = name && name !== detail ? name + ' · ' + detail : detail;
      button.textContent = (recurring ? t('订阅','Subscribe') : t('购买','Buy')) + ' · RM ' + (offer.amount / 100).toFixed(2);
      button.className = 'primary';
      button.onclick = () => run(async () => {
        const checkout = await request(path + '/checkout',{sku:offer.sku});
        if (checkout.url) return redirect(checkout.url);
        state = checkout.status;
        await load(false);
      });
      card.append(label,button);
      grid.append(card);
    }
  }
  document.querySelectorAll('button').forEach(b => b.disabled = busy);
}
async function run(action) {
  if (busy) return;
  busy = true;
  render();
  try { await action(); }
  catch (e) { state = e.message; if (!sessionStorage.shopToken) catalog = balance = undefined; }
  finally { busy = false; render(); }
}
async function load(check = true) {
  if (check && order) {
    try { state = (await request(path + '/orders/' + encodeURIComponent(order) + '/check',{})).status; }
    catch (error) { if (error.message !== '404') throw error; state = '404'; }
  }
  [catalog,balance] = await Promise.all([request(path),request('/v1/ai-credits')]);
  if (['no_offers','checkout_disabled'].includes(state)) state = '';
  if (!catalog.offers.length && (!state || state === 'error'))
    state = catalog.checkoutEnabled === false ? 'checkout_disabled' : 'no_offers';
}
$('login').onsubmit = e => { e.preventDefault(); run(async () => { await login($('login')); await load(); }); };
$('language').onclick = () => { zh = !zh; sessionStorage.shopLang = zh ? 'zh' : 'en'; render(); };
$('logout').onclick = () => { signOut(); location.replace('/shop/'); };
$('manage').onclick = () => run(async () => redirect((await request(path + '/portal',{})).url));
$('refresh').onclick = () => run(() => { state = ''; return load(); });
window.addEventListener('pageshow', () => { if (sessionStorage.shopToken) run(load); else render(); });
render();
