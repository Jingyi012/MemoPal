const storage = sessionStorage;
export function signOut() {
  storage.removeItem('shopToken');
  storage.removeItem('shopAccount');
}
export async function request(path, body) {
  const token = storage.getItem('shopToken');
  const response = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(body && {'Content-Type':'application/json'}), ...(token && {Authorization:'Bearer ' + token}) },
    body: body && JSON.stringify(body), cache:'no-store', redirect:'error'
  });
  if (response.status === 401) signOut();
  if (!response.ok) throw new Error(String(response.status));
  const result = await response.json();
  if (!result.success) throw new Error('unavailable');
  return result.data;
}
export async function login(form) {
  const {email, password} = Object.fromEntries(new FormData(form));
  const deviceId = storage.shopDevice ||= crypto.randomUUID();
  const account = await request('/auth/login',{email,password,deviceId,deviceName:'MemoPal Web'});
  form.reset();
  storage.shopToken = account.token;
  storage.shopAccount = account.user.email || email;
}
export function redirect(url) {
  const target = new URL(url);
  if (!['https://checkout.stripe.com','https://billing.stripe.com'].includes(target.origin)) throw new Error('invalid');
  location.assign(target);
}
