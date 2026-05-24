#!/usr/bin/env node
'use strict';

/**
 * Generate a real Firebase ID token for API testing (Option 3).
 *
 * Prerequisites:
 *   1. FIREBASE_SERVICE_ACCOUNT_PATH in .env (or creds/csc-backend-firebase-sa.json)
 *   2. FIREBASE_WEB_API_KEY in .env — Firebase Console → Project settings → General → Web API Key
 *
 * Usage:
 *   node scripts/generate-test-id-token.js
 *   node scripts/generate-test-id-token.js --uid test-user-001 --phone +919876543210
 *   npm run firebase:test-token
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const opts = {
    uid: 'test-user-0987',
    phone: '+918877387656',
    // name: 'Test User',
  };

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--uid' && args[i + 1]) opts.uid = args[++i];
    else if (args[i] === '--phone' && args[i + 1]) opts.phone = args[++i];
    else if (args[i] === '--name' && args[i + 1]) opts.name = args[++i];
    else if (args[i] === '--help' || args[i] === '-h') {
      opts.help = true;
    }
  }

  if (opts.help) {
    console.log(`
Generate Firebase ID token for Postman / curl testing.

Options:
  --uid    Firebase UID (default: test-user-001)
  --phone  E.164 phone, e.g. +919876543210 (default: +919876543210)
  --name   Display name (default: Test User)

Requires in .env:
  FIREBASE_SERVICE_ACCOUNT_PATH
  FIREBASE_WEB_API_KEY
`);
    process.exit(0);
  }

  return opts;
};

const initAdmin = () => {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
    || './creds/csc-backend-firebase-sa.json';
  const resolved = path.resolve(process.cwd(), serviceAccountPath);

  if (!fs.existsSync(resolved)) {
    console.error(`Service account not found: ${resolved}`);
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(resolved, 'utf8'));

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id,
    });
  }

  return serviceAccount.project_id;
};

const ensureTestUser = async ({ uid, phone, name }) => {
  try {
    await admin.auth().getUser(uid);
    await admin.auth().updateUser(uid, {
      phoneNumber: phone,
      displayName: name,
    });
    console.log(`Updated Firebase user: ${uid}`);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      await admin.auth().createUser({
        uid,
        phoneNumber: phone,
        displayName: name,
      });
      console.log(`Created Firebase user: ${uid}`);
    } else {
      throw err;
    }
  }
};

const exchangeCustomToken = async (customToken, apiKey) => {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: customToken,
      returnSecureToken: true,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error?.message || JSON.stringify(data));
  }

  return data;
};

const main = async () => {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  if (!apiKey) {
    console.error(
      'Missing FIREBASE_WEB_API_KEY in .env\n'
      + 'Get it from: Firebase Console → Project settings → General → Web API Key',
    );
    process.exit(1);
  }

  const { uid, phone, name } = parseArgs();
  const projectId = initAdmin();

  await ensureTestUser({ uid, phone, name });

  const customToken = await admin.auth().createCustomToken(uid);
  const { idToken, refreshToken, expiresIn } = await exchangeCustomToken(customToken, apiKey);

  // Verify token has phone_number (needed for /verify-otp)
  const decoded = await admin.auth().verifyIdToken(idToken);

  console.log('\n--- Firebase ID token (valid ~1 hour) ---\n');
  console.log(idToken);
  console.log('\n--- Token claims ---');
  console.log(JSON.stringify({
    uid: decoded.uid,
    phone_number: decoded.phone_number || '(not in token — use /google or dev bypass for verify-otp)',
    name: decoded.name,
  }, null, 2));

  console.log('\n--- curl: verify-otp ---\n');
  console.log(`curl -X POST http://localhost:3000/api/v1/auth/verify-otp \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone": "${phone}",
    "idToken": "${idToken}",
    "name": "${name}"
  }'`);

  console.log('\n--- curl: google (if verify-otp fails without phone_number) ---\n');
  console.log(`curl -X POST http://localhost:3000/api/v1/auth/google \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone": "${phone}",
    "idToken": "${idToken}",
    "name": "${name}"
  }'`);

  console.log('\n--- Postman ---');
  console.log('Paste idToken into body.idToken and set phone to:', phone);
  console.log(`Project: ${projectId} | expiresIn: ${expiresIn}s`);
  if (refreshToken) console.log('(Firebase refreshToken also returned — not used by CSC API)');
};

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
