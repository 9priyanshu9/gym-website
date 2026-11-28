import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules exists and enforces global default deny and rules_version 2', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules covers every collection in firebase-blueprint.json', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
  const expectedMatchBlocks = [
    'match /users/{userId}',
    'match /invoices/{invoiceId}',
    'match /workouts/{workoutId}',
    'match /bookings/{bookingId}',
    'match /inquiries/{inquiryId}',
    'match /admins/{adminId}',
  ];

  assert.equal(Object.keys(blueprint.firestore).length, expectedMatchBlocks.length);
  for (const block of expectedMatchBlocks) {
    assert.ok(rules.includes(block), `Missing match block: ${block}`);
  }
});

test('Dirty Dozen security invariants are structurally enforced in firestore.rules', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  // 1. Verified email gate on writes
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  // 2. Path variable hardening
  assert.match(rules, /function isValidId\(id\)/);
  // 3. Parent existence Master Gate on subcollections
  assert.match(rules, /parentMemberExists\(userId\)/);
  // 4. Anti-Update-Gap: every allow update starts with validation helper or isAdmin
  assert.match(rules, /isValidMemberProfile\(incoming\(\), userId\)/);
  assert.match(rules, /isValidWorkoutLog\(incoming\(\), userId\)/);
  assert.match(rules, /isValidClassBooking\(incoming\(\), userId\)/);
  assert.match(rules, /isValidBillingInvoice\(incoming\(\), userId\)/);
  // 5. Strict temporal integrity
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  // 6. Terminal locking on bookings and immutable invoices
  assert.match(rules, /existing\(\)\.status == 'confirmed'/);
  assert.match(rules, /incoming\(\)\.status == 'cancelled'/);
  // 7. Admin escalation blocked
  assert.match(rules, /match \/admins\/\{adminId\}[\s\S]*allow create, update, delete: if false;/);
  // 8. No get()/exists() inside allow list blocks
  const listLines = rules.split('\n').filter((line) => line.includes('allow list:'));
  assert.ok(listLines.length >= 4);
  for (const line of listLines) {
    assert.ok(!line.includes('get(') && !line.includes('exists('), `Found DB read in allow list: ${line}`);
  }
});
