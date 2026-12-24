import { products, createInquiry, inquiryFields } from './catalog.mjs?v=5';

const choices = document.querySelector('#product-choices');
for (const product of products) {
  const row = document.createElement('div');
  row.className = 'choice-row';
  row.innerHTML = `<label class="choice-label"><input type="checkbox" name="product" value="${product.id}"><span>${product.name}</span></label><label class="quantity-label"><span class="sr-only">${product.name} adedi</span><input type="number" id="qty-${product.id}" value="1" min="1" max="9999" step="1" inputmode="numeric" disabled><span>adet</span></label>`;
  choices.append(row);
  row.querySelector('input[type="checkbox"]').addEventListener('change', event => {
    row.querySelector('input[type="number"]').disabled = !event.target.checked;
    document.querySelector('#form-error').textContent = '';
  });
}

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');
function setMenu(open) {
  siteNav.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}
menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setMenu(!siteNav.classList.contains('open')));
siteNav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('click', event => { if (!event.target.closest('.site-header')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !siteNav.classList.contains('open')) return;
  setMenu(false);
  menuToggle.focus();
});

const productDialog = document.querySelector('#product-dialog');
const inquiryDialog = document.querySelector('#inquiry-dialog');
let selectedProduct;
let toastTimer;
function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3500);
}
function selectProduct(id) {
  const checkbox = choices.querySelector(`input[value="${id}"]`);
  checkbox.checked = true;
  document.querySelector(`#qty-${id}`).disabled = false;
}
for (const button of document.querySelectorAll('[data-product]')) {
  button.addEventListener('click', () => {
    selectedProduct = products.find(product => product.id === button.dataset.product);
    if (!selectedProduct) return;
    document.querySelector('#dialog-type').textContent = selectedProduct.type;
    document.querySelector('#product-dialog-title').textContent = selectedProduct.name;
    document.querySelector('#dialog-description').textContent = selectedProduct.description;
    document.querySelector('#dialog-use').textContent = selectedProduct.use;
    document.querySelector('#dialog-note').textContent = selectedProduct.note;
    productDialog.showModal();
  });
}
for (const dialog of [productDialog, inquiryDialog]) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
}
document.querySelector('#add-product').addEventListener('click', () => {
  if (!selectedProduct) return;
  selectProduct(selectedProduct.id);
  productDialog.close();
  document.querySelector('#teklif').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  choices.querySelector(`input[value="${selectedProduct.id}"]`).focus({ preventScroll: true });
  notify(`${selectedProduct.name} ihtiyaç listenize eklendi.`);
});
document.querySelector('#restaurant-set').addEventListener('click', () => {
  for (const id of ['review-card', 'counter-stand', 'wristband']) selectProduct(id);
  document.querySelector('#form-error').textContent = '';
  document.querySelector('[name="contact"]').focus();
  notify('Yorum kartı, stand ve bileklik seçildi. Adetleri düzenleyebilirsiniz.');
});
const INQUIRY_EMAIL = 'info@dokunn.com';
const INQUIRY_ENDPOINT = 'https://api.web3forms.com/submit';
// Public form identifier, not a secret: it can only deliver to the address it was created for.
const INQUIRY_ACCESS_KEY = 'c21d99fa-8e7e-414b-a84e-198bc088f91c';
// Shared hCaptcha site key that Web3Forms documents for its free plan.
const CAPTCHA_SITE_KEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';
let captchaId;
function loadCaptcha() {
  const container = document.querySelector('#form-captcha');
  window.onInquiryCaptchaLoad = () => {
    captchaId = window.hcaptcha.render(container, {
      sitekey: CAPTCHA_SITE_KEY,
      size: container.clientWidth < 303 ? 'compact' : 'normal',
      callback: () => { document.querySelector('#form-error').textContent = ''; }
    });
  };
  const script = document.createElement('script');
  script.src = 'https://js.hcaptcha.com/1/api.js?onload=onInquiryCaptchaLoad&render=explicit&hl=tr';
  script.async = true;
  document.head.append(script);
}
// Load the third-party captcha only when the visitor gets close to the form.
const captchaObserver = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  captchaObserver.disconnect();
  loadCaptcha();
}, { rootMargin: '600px' });
captchaObserver.observe(document.querySelector('#inquiry-form'));
const dialogStates = {
  draft: ['Talep taslağı hazır.', 'Henüz gönderilmedi. E-posta uygulamanızda açarak veya metni kopyalayarak bize iletebilirsiniz.'],
  sent: ['Talebiniz gönderildi.', 'Teşekkürler. En kısa sürede size dönüş yapacağız. Talebinizin özeti:'],
  failed: ['Talebiniz gönderilemedi.', `Bilgileriniz silinmedi. Aşağıdaki metni e-posta uygulamanızla ${INQUIRY_EMAIL} adresine gönderebilir veya biraz sonra yeniden deneyebilirsiniz.`]
};
function showInquiry(state, text, sender) {
  const [title, message] = dialogStates[state];
  document.querySelector('#inquiry-dialog-title').textContent = title;
  document.querySelector('#inquiry-message').textContent = message;
  document.querySelector('#inquiry-text').value = text;
  document.querySelector('#copy-status').textContent = '';
  const mail = document.querySelector('#mail-inquiry');
  mail.hidden = state === 'sent';
  mail.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(`Teklif talebi: ${sender}`)}&body=${encodeURIComponent(text)}`;
  if (!inquiryDialog.open) inquiryDialog.showModal();
}
async function sendInquiry({ 'E-posta': email, ...fields }, sender, botcheck, captchaToken) {
  const response = await fetch(INQUIRY_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: INQUIRY_ACCESS_KEY,
      subject: `Teklif talebi: ${sender}`,
      from_name: 'Dokunn web sitesi',
      ...fields,
      // The service uses the "email" name for the reply address.
      ...(email && { email }),
      ...(botcheck && { botcheck }),
      ...(captchaToken && { 'h-captcha-response': captchaToken })
    }),
    signal: AbortSignal.timeout(20_000)
  });
  const result = await response.json();
  if (!response.ok || result.success !== true) throw new Error('Inquiry was not accepted');
}
let sending = false;
document.querySelector('#inquiry-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return;
  const form = event.currentTarget;
  const data = new FormData(form);
  const formError = document.querySelector('#form-error');
  const contact = data.get('contact').trim();
  if (!contact) {
    formError.textContent = 'Adınızı yazın.';
    form.elements.contact.focus();
    return;
  }
  const sender = data.get('business').trim() || contact;
  let fields;
  let text;
  try {
    const items = data.getAll('product').map(id => ({ id, quantity: Number(document.querySelector(`#qty-${id}`).value) }));
    const input = { business: data.get('business'), sector: data.get('sector'), contact: data.get('contact'), email: data.get('email'), phone: data.get('phone'), items, note: data.get('note') };
    fields = inquiryFields(input);
    text = createInquiry(input);
    formError.textContent = '';
  } catch (error) {
    formError.textContent = error.message;
    choices.querySelector('input').focus();
    return;
  }
  // If the captcha could not load, still try: a refusal leads to the e-mail fallback.
  const captchaToken = captchaId === undefined ? '' : window.hcaptcha.getResponse(captchaId);
  if (captchaId !== undefined && !captchaToken) {
    formError.textContent = 'Lütfen “Ben bir insanım” kutusunu işaretleyin.';
    return;
  }
  const button = form.querySelector('.form-submit');
  const label = button.querySelector('b');
  sending = true;
  button.disabled = true;
  label.textContent = 'Gönderiliyor…';
  let state = 'sent';
  try {
    await sendInquiry(fields, sender, data.get('botcheck'), captchaToken);
    form.reset();
    for (const quantity of choices.querySelectorAll('input[type="number"]')) quantity.disabled = true;
  } catch {
    state = 'failed';
  } finally {
    if (captchaId !== undefined) window.hcaptcha.reset(captchaId);
    sending = false;
    button.disabled = false;
    label.textContent = 'Talebi gönder';
  }
  showInquiry(state, text, sender);
});
document.querySelector('#copy-inquiry').addEventListener('click', async () => {
  const textarea = document.querySelector('#inquiry-text');
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(textarea.value);
    status.textContent = 'Metin panoya kopyalandı.';
  } catch {
    textarea.focus();
    textarea.select();
    status.textContent = 'Otomatik kopyalama kullanılamıyor. Seçili metni cihazınızın Kopyala komutuyla kopyalayabilirsiniz.';
  }
});

// Progressive enhancement for browsers with the page-scoped WebMCP interface.
if (document.modelContext?.registerTool) {
  const lifecycle = new AbortController();
  addEventListener('pagehide', () => lifecycle.abort(), { once: true });
  const tool = {
    name: 'prepare_inquiry_draft',
    title: 'Teklif talebi taslağı hazırla',
    description: 'Seçilen NFC ürünlerini forma aktarır ve görünür teklif taslağını açar. Bilgi göndermez, panoya kopyalamaz veya sipariş oluşturmaz.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['business', 'items'],
      properties: {
        business: { type: 'string', minLength: 1, maxLength: 100 },
        items: { type: 'array', minItems: 1, maxItems: 6, items: { type: 'object', additionalProperties: false, required: ['id', 'quantity'], properties: { id: { type: 'string', enum: products.map(p => p.id) }, quantity: { type: 'integer', minimum: 1, maximum: 9999 } } } },
        note: { type: 'string', maxLength: 1000 }
      }
    },
    annotations: { readOnlyHint: false, untrustedContentHint: true },
    execute(input) {
      if (!input || typeof input.business !== 'string' || input.business.length > 100 || (input.note !== undefined && (typeof input.note !== 'string' || input.note.length > 1000)) || !Array.isArray(input.items) || input.items.length > 6 || input.items.some(item => !item || typeof item !== 'object') || new Set(input.items.map(i => i.id)).size !== input.items.length) throw new Error('Geçerli işletme, benzersiz ürünler ve adetler girin.');
      const draft = createInquiry(input);
      const form = document.querySelector('#inquiry-form');
      form.elements.business.value = input.business.trim();
      form.elements.sector.value = '';
      form.elements.note.value = input.note || '';
      for (const product of products) {
        const item = input.items.find(i => i.id === product.id);
        choices.querySelector(`input[value="${product.id}"]`).checked = Boolean(item);
        const quantity = document.querySelector(`#qty-${product.id}`);
        quantity.disabled = !item;
        quantity.value = item ? item.quantity : 1;
      }
      productDialog.close();
      document.querySelector('#form-error').textContent = '';
      showInquiry('draft', draft, input.business.trim());
      return { status: 'draft_ready', sent: false, draft };
    }
  };
  try { Promise.resolve(document.modelContext.registerTool(tool, { signal: lifecycle.signal })).catch(() => {}); } catch { /* The ordinary UI remains available. */ }
}
