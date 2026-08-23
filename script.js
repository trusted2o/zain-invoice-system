const VAT_RATE = 0.15;
const START_INVOICE_NO = 293;

const $ = (id) => document.getElementById(id);
const customerInput = $('customerInput');
const finalPriceInput = $('finalPriceInput');
let stampEnabled = false;

function money(value) {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function plainMoney(value) {
  const n = Number(value || 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function calculateFromVatInclusive(finalPrice) {
  const final = Math.max(0, Number(finalPrice) || 0);
  const beforeVat = Math.round((final / (1 + VAT_RATE)) * 100) / 100;
  const vat = Math.round((final - beforeVat) * 100) / 100;
  return { beforeVat, vat, final };
}

function getInvoiceNumber() {
  const saved = Number(localStorage.getItem('exactTravelInvoiceNumber'));
  if (Number.isFinite(saved) && saved > 0) return saved;
  localStorage.setItem('exactTravelInvoiceNumber', String(START_INVOICE_NO));
  return START_INVOICE_NO;
}

function setInvoiceNumber(value) {
  localStorage.setItem('exactTravelInvoiceNumber', String(value));
  $('invoiceNo').textContent = value;
}

function formatDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

function formatTime(date = new Date()) {
  let h = date.getHours();
  const min = String(date.getMinutes()).padStart(2, '0');
  const meridiem = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${meridiem} ${String(h).padStart(2, '0')}:${min}`;
}

function arabicUnder100(n) {
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const teens = {
    10: 'عشرة', 11: 'أحد عشر', 12: 'اثنا عشر', 13: 'ثلاثة عشر', 14: 'أربعة عشر',
    15: 'خمسة عشر', 16: 'ستة عشر', 17: 'سبعة عشر', 18: 'ثمانية عشر', 19: 'تسعة عشر'
  };
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  if (n < 10) return ones[n];
  if (n < 20) return teens[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${ones[o]} و${tens[t]}` : tens[t];
}

function arabicUnder1000(n) {
  const hundreds = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (!h) return arabicUnder100(rest);
  if (!rest) return hundreds[h];
  return `${hundreds[h]} و${arabicUnder100(rest)}`;
}

function arabicInteger(n) {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'صفر';
  if (n < 1000) return arabicUnder1000(n);
  if (n < 1000000) {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    let t;
    if (thousands === 1) t = 'الف';
    else if (thousands === 2) t = 'ألفان';
    else if (thousands >= 3 && thousands <= 10) t = `${arabicUnder1000(thousands)} آلاف`;
    else t = `${arabicUnder1000(thousands)} ألف`;
    return rest ? `${t} و${arabicUnder1000(rest)}` : t;
  }
  return String(n);
}

function amountWordsSAR(value) {
  const num = Number(value) || 0;
  const whole = Math.floor(num);
  const halalas = Math.round((num - whole) * 100);
  let text = `${arabicInteger(whole)} ريال`;
  if (halalas > 0) text += ` و${arabicInteger(halalas)} هللة`;
  return `${text} فقط لا غير`;
}

function refreshInvoiceMeta() {
  const params = new URLSearchParams(location.search);
  if (params.get('fixed') === '1') {
    $('invoiceNo').textContent = '293';
    $('invoiceDate').textContent = '2026/08/22';
    $('invoiceTime').textContent = 'PM 09:33';
    return;
  }
  const now = new Date();
  $('invoiceNo').textContent = getInvoiceNumber();
  $('invoiceDate').textContent = formatDate(now);
  $('invoiceTime').textContent = formatTime(now);
}

function updateInvoice() {
  const name = customerInput.value.trim() || 'SHERAZ ASLAM';
  const { beforeVat, vat, final } = calculateFromVatInclusive(finalPriceInput.value);

  $('descriptionName').textContent = name;
  $('lineBeforeVat').textContent = money(beforeVat);
  $('lineVat').textContent = money(vat);
  $('lineTotal').textContent = money(beforeVat);
  $('lineFinal').textContent = money(final);

  $('sumBeforeVat').textContent = plainMoney(beforeVat);
  $('sumVat').textContent = plainMoney(vat);
  $('sumFinal').textContent = plainMoney(final);
  $('cashFinal').textContent = plainMoney(final);
  $('paidFinal').textContent = plainMoney(final);
  $('amountWords').textContent = amountWordsSAR(final);

  $('controlBeforeVat').textContent = money(beforeVat);
  $('controlVat').textContent = money(vat);
  $('controlTotal').textContent = money(final);
}

function setStamp(enabled) {
  stampEnabled = enabled;
  $('nonRefundableStamp').classList.toggle('visible', enabled);
  $('nonRefundableBtn').classList.toggle('active', enabled);
  $('stampStatus').textContent = enabled ? 'ON - NOT REFUNDABLE' : 'OFF';
  $('nonRefundableBtn').textContent = enabled ? 'Remove Non Refundable' : 'Non Refundable';
}

function newInvoice() {
  setInvoiceNumber(getInvoiceNumber() + 1);
  customerInput.value = '';
  finalPriceInput.value = '';
  setStamp(false);
  refreshInvoiceMeta();
  updateInvoice();
  customerInput.focus();
}

customerInput.addEventListener('input', updateInvoice);
finalPriceInput.addEventListener('input', updateInvoice);
$('nonRefundableBtn').addEventListener('click', () => setStamp(!stampEnabled));
$('printBtn').addEventListener('click', () => {
  refreshInvoiceMeta();
  updateInvoice();
  window.print();
});
$('newBtn').addEventListener('click', newInvoice);

const params = new URLSearchParams(location.search);
if (params.get('stamp') === '1') setStamp(true);
refreshInvoiceMeta();
updateInvoice();
