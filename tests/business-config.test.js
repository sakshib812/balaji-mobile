/**
 * Balaji Mobile - Business Config Tests
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const business = require('../data/business.json');

test('business.json contains confirmed business details from card', () => {
  assert.equal(business.brandName, 'श्री Bala Ji Mobile');
  assert.equal(business.legalName, 'M/s. श्री Bala Ji Mobile');
  assert.equal(business.phone.display, '94170-24178');
  assert.equal(business.phone.international, '+91 94170 24178');
  assert.equal(business.phone.tel, '+919417024178');
  assert.equal(business.address.line1, 'Bus Stand Road');
  assert.equal(business.address.line2, 'Near Darshan Diary');
  assert.equal(business.address.area, 'Maur Mandi (BTI)');
  assert.ok(Array.isArray(business.dealsIn));
  assert.ok(business.dealsIn.includes('New mobile handsets'));
  assert.ok(business.dealsIn.includes('Mobile glass'));
});

test('unprovided fields are empty strings/objects and must not be fabricated', () => {
  assert.equal(business.email, '');
  assert.equal(business.phone.whatsapp, '');
  assert.equal(business.hours, '');
  assert.equal(business.legal.gst, '');
  assert.equal(business.legal.registration, '');
  assert.deepEqual(business.social, {});
  assert.equal(business.address.city, '');
  assert.equal(business.address.state, '');
  assert.equal(business.address.postalCode, '');
});
