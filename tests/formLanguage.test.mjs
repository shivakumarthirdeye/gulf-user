import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import test from 'node:test';
import { translateStaticText } from '../src/i18n/staticTranslations.js';
import { formArabicTranslations } from '../src/i18n/formTranslations.js';
import { GULF_COUNTRIES } from '../src/modules/vehicleListing/config/gulfLocations.config.js';
import { DEALER_STEPS } from '../src/modules/dealer/constants/dealerSteps.js';

const assertLocalized = (source) => {
  if (typeof source !== 'string' || !/[a-z]/i.test(source)) return;
  // Technical abbreviations, contact examples and unchanged proper brand names.
  if (/^\d+x\d+$|^(?:#|https?:|email@|seller@)|^(?:CVT|DCT|ABS|USB|LED|GPS|Bluetooth|BHD|SAR|AED|OMR|KWD|QAR)$/i.test(source)) return;
  assert.match(translateStaticText('ar', source), /[\u0600-\u06ff]/u, source);
  assert.equal(translateStaticText('en', source), source);
};

test('form dictionary preserves English and supplies Arabic for every message', () => {
  for (const [source, arabic] of Object.entries(formArabicTranslations)) {
    assert.match(arabic, /[\u0600-\u06ff]/u, source);
    assert.equal(translateStaticText('en', source), source);
    assert.equal(translateStaticText('ar', source), arabic, source);
  }
});

test('all seven category forms translate fields, placeholders, options and features', async () => {
  const directory = new URL('../src/modules/vehicleListing/config/categoryForms/', import.meta.url);
  const files = (await readdir(directory)).filter((file) => file.endsWith('.config.js'));
  assert.equal(files.length, 7);
  const inspect = (node, key = '') => {
    if (typeof node === 'string') {
      if (['label', 'title', 'description', 'placeholder', 'options'].includes(key)) assertLocalized(node);
    } else if (Array.isArray(node)) node.forEach((item) => inspect(item, key));
    else if (node && typeof node === 'object') Object.entries(node).forEach(([name, value]) => inspect(value, name));
  };
  for (const file of files) inspect(await import(new URL(file, directory)));
});

test('dealer steps and all GCC location choices have Arabic labels', () => {
  DEALER_STEPS.forEach((step) => assertLocalized(step.label));
  for (const country of GULF_COUNTRIES) {
    assertLocalized(country.name);
    for (const governorate of country.governorates) {
      assertLocalized(governorate.name);
      governorate.cities.forEach(assertLocalized);
    }
  }
});

test('dynamic form messages preserve counts, payment amounts, filenames and calling codes', () => {
  const examples = [
    ['Select fuel type', 'اختر نوع الوقود'],
    ['Mobile Number must be 8 digits for +973', 'يجب أن يتكوّن رقم الجوال من 8 أرقام لرمز الاتصال +973'],
    ['VIN is required', 'رقم الهيكل مطلوب'],
    ['Use BHD 2.000, pay BHD 3.000 by card', 'استخدم BHD 2.000 وادفع BHD 3.000 بالبطاقة'],
    ['Wallet will cover BHD 2.000 and BHD 3.000 remains for card payment.', 'ستغطي المحفظة BHD 2.000 ويتبقى BHD 3.000 للدفع بالبطاقة.'],
    ['120/2000 characters', '120/2000 حرف'],
    ['Sunday opening time', 'وقت فتح يوم الأحد'],
    ['Please upload desktop creative', 'يرجى رفع التصميم المخصص لـ سطح المكتب'],
    ['Up to 20 Photos per Vehicle', 'حتى 20 صور لكل مركبة'],
    ['30 days + 10 days free', '30 يومًا + 10 أيام مجانية'],
    ['2/3 complete', 'اكتمل 2 من 3'],
    ['1440 x 300 px', '1440 × 300 بكسل'],
    ['license.pdf is too large. Each image must be 5 MB or smaller.', 'حجم license.pdf كبير جدًا. يجب ألا يتجاوز حجم كل صورة 5 ميجابايت.'],
  ];
  for (const [source, arabic] of examples) {
    assert.equal(translateStaticText('ar', source), arabic, source);
    assert.equal(translateStaticText('en', source), source);
  }
  for (const source of ['Toyota Land Cruiser', 'INV-2026-54821', 'https://example.com/day', '+973 12345678', 'WVWZZZ1JZXW000001', 'seller@example.com']) {
    assert.equal(translateStaticText('ar', source), source);
  }
});
