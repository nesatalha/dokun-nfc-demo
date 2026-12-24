export const products = [
  { id: 'review-card', name: 'Yorum Kartı', type: '01 / KART', description: 'İşletmenize özel tasarımlı NFC kart ile Google yorum sayfanıza kolay erişim.', use: 'Hesap sunumunda, kasada veya hizmetin sonunda müşterinizi deneyimini paylaşmaya davet edin. Kartın NFC bağlantısı ve varsa QR kodu aynı resmi Google yorum adresine yönlendirilir.', note: 'Doğru işletme ve şube onaylanır. Google\'ın sağladığı resmi yorum bağlantısı kullanılır; yıldız veya yorum metni önceden seçilmez.' },
  { id: 'wristband', name: 'Servis Bilekliği', type: '02 / BİLEKLİK', description: 'Servis ekibinizin yanında taşıdığı, müşterinin telefonuyla okuyabildiği bir NFC temas noktası.', use: 'Müşterinin isteğiyle telefon bilekliğe yaklaştırılır; menü veya Google yorum bağlantısı açılır. Etkinliklerde program sayfasına yönlendirme için de kullanılabilir.', note: 'Telefonla NDEF bağlantı okumaya uygun çip ve doğru bileklik modeli seçilmelidir. Tek başına personel takibi, ödeme veya otomatik yorum sağlamaz. QR seçeneği baskı alanına bağlıdır.' },
  { id: 'counter-stand', name: 'Tezgâh Standı', type: '03 / STAND', description: 'Kasada ve resepsiyonda fark edilen, işletmenizin bağlantısını paylaşan masaüstü bir nokta.', use: 'Stand üzerindeki NFC alanına telefon yaklaştırılır veya basılı QR okutulur. Yorum, rezervasyon ya da iletişim sayfası açılır.', note: 'Stand malzemesi, ölçüleri ve baskı modeli birlikte seçilir. Metal yüzeyde uygun NFC etiket kullanılmalı ve montajdan sonra okuma testi yapılmalıdır.' },
  { id: 'menu-tag', name: 'Menü & Masa Etiketi', type: '04 / ETİKET', description: 'Masanızı mevcut dijital menünüze bağlayan, az yer kaplayan bir NFC etiketi.', use: 'Müşteri NFC veya QR ile menü adresini açar. Aynı bağlantı altında menü içeriği güncellendiğinde etiket değişmeden yeni içerik görülebilir.', note: 'Dijital menü sitesi, sipariş veya ödeme sistemi temel ürüne dahil değildir. Masa malzemesine göre standart veya metal üstü etiket ve uygun koruyucu baskı seçilir.' },
  { id: 'business-card', name: 'Dijital Kartvizit', type: '05 / KARTVİZİT', description: 'Tanıştığınız kişiyi iletişim sayfanıza, portfolyonuza veya WhatsApp bağlantınıza ulaştırın.', use: 'Toplantı, fuar veya saha ziyaretinde kartı telefona yaklaştırın. Alıcı açılan sayfadan iletişim bilgilerinizi görüntüleyebilir.', note: 'Mevcut profil ya da web adresiniz kullanılabilir. Yeni profil sayfası ayrı kapsamdır. Telefon rehberine ekleme kullanıcının onayına ve hedef sayfanın özelliklerine bağlıdır.' },
  { id: 'guest-keyring', name: 'Misafir Anahtarlığı', type: '06 / ANAHTARLIK', description: 'Misafirinizin yanında taşıdığı anahtarlığı, otelinizin dijital rehberine dönüştürün.', use: 'Otel konumu, kahvaltı saatleri, çevre önerileri veya resepsiyon iletişimi için mevcut rehber bağlantısını paylaşın.', note: 'Bu ürün kapı açma kartı değildir. Telefonla URL okumayı destekleyen NFC modeli seçilir. Rehber sayfası oluşturma ayrı hizmettir; kişisel veya gizli bilgiler açık bağlantıya konulmamalıdır.' }
];

// Only what the visitor filled in, in the order it should be read.
export function inquiryFields({ business = '', sector = '', contact = '', email = '', phone = '', items = [], note = '' }) {
  const lines = items.map(({ id, quantity }) => {
    const product = products.find(p => p.id === id);
    if (!product) throw new Error('Geçerli bir ürün seçin.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) throw new Error('Adet 1 ile 9999 arasında bir tam sayı olmalı.');
    return `${product.name} (${quantity} adet)`;
  });
  const fields = { Ad: contact, Telefon: phone, 'E-posta': email, İşletme: business, Sektör: sector, Ürünler: lines.join(', '), Not: note };
  return Object.fromEntries(Object.entries(fields).map(([label, value]) => [label, value.trim()]).filter(([, value]) => value));
}

export function createInquiry(input) {
  return Object.entries(inquiryFields(input)).map(([label, value]) => `${label}: ${value}`).join('\n');
}
