import { products, createInquiry } from './catalog.mjs';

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
  document.querySelector('[name="business"]').focus();
  notify('Yorum kartı, stand ve bileklik seçildi. Adetleri düzenleyebilirsiniz.');
});
document.querySelector('#inquiry-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  try {
    const items = data.getAll('product').map(id => ({ id, quantity: Number(document.querySelector(`#qty-${id}`).value) }));
    const result = createInquiry({ business: data.get('business'), sector: data.get('sector'), items, note: data.get('note') });
    document.querySelector('#form-error').textContent = '';
    document.querySelector('#inquiry-text').value = result;
    document.querySelector('#copy-status').textContent = '';
    inquiryDialog.showModal();
  } catch (error) {
    document.querySelector('#form-error').textContent = error.message;
    choices.querySelector('input').focus();
  }
});
document.querySelector('#copy-inquiry').addEventListener('click', async () => {
  const textarea = document.querySelector('#inquiry-text');
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(textarea.value);
    status.textContent = 'Metin panoya kopyalandı. Henüz bir yere gönderilmedi.';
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
      document.querySelector('#inquiry-text').value = draft;
      document.querySelector('#copy-status').textContent = '';
      if (!inquiryDialog.open) inquiryDialog.showModal();
      return { status: 'draft_ready', sent: false, draft };
    }
  };
  try { Promise.resolve(document.modelContext.registerTool(tool, { signal: lifecycle.signal })).catch(() => {}); } catch { /* The ordinary UI remains available. */ }
}
