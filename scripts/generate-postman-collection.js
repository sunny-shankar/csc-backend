#!/usr/bin/env node
'use strict';

/**
 * Generates Postman collection + environment for CSC Backend API.
 * Run: node scripts/generate-postman-collection.js
 */

const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'postman');

const TOKEN_TEST_SCRIPT = [
  'if (pm.response.code === 200 || pm.response.code === 201) {',
  '  const json = pm.response.json();',
  '  if (json.data?.accessToken) {',
  "    pm.collectionVariables.set('accessToken', json.data.accessToken);",
  '  }',
  '  if (json.data?.refreshToken) {',
  "    pm.collectionVariables.set('refreshToken', json.data.refreshToken);",
  '  }',
  '  if (json.data?.user?.id) {',
  "    pm.collectionVariables.set('userId', json.data.user.id);",
  '  }',
  '}',
].join('\n');

const SAVE_ID_SCRIPT = (varName, dataPath) => [
  'if (pm.response.code === 200 || pm.response.code === 201) {',
  '  const json = pm.response.json();',
  `  const parts = '${dataPath}'.split('.');`,
  '  let val = json.data;',
  '  for (const p of parts) { val = val?.[p]; }',
  '  if (val) {',
  `    pm.collectionVariables.set('${varName}', val);`,
  '  }',
  '}',
].join('\n');

const SAVE_PRESIGN_SCRIPT = [
  'if (pm.response.code === 200) {',
  '  const json = pm.response.json();',
  '  if (json.data?.key) pm.collectionVariables.set("photoKey", json.data.key);',
  '  if (json.data?.uploadUrl) pm.collectionVariables.set("uploadUrl", json.data.uploadUrl);',
  '}',
].join('\n');

const jsonBody = (obj) => ({
  mode: 'raw',
  raw: JSON.stringify(obj, null, 2),
  options: { raw: { language: 'json' } },
});

const makeUrl = (route) => ({
  raw: `{{baseUrl}}${route}`,
  host: ['{{baseUrl}}'],
  path: route.replace(/^\//, '').split('/'),
});

const makeRequest = ({
  name,
  method,
  route,
  body,
  query,
  auth = true,
  description,
  testScript,
}) => {
  const req = {
    name,
    request: {
      method,
      header: [],
      url: makeUrl(route),
      description: description || '',
    },
  };

  if (body) {
    req.request.header.push({ key: 'Content-Type', value: 'application/json' });
    req.request.body = jsonBody(body);
  }

  if (query?.length) {
    req.request.url.query = query.map((q) => ({
      key: q.key,
      value: q.value,
      description: q.description || '',
      disabled: q.disabled || false,
    }));
  }

  if (auth === false) {
    req.request.auth = { type: 'noauth' };
  }

  if (testScript) {
    req.event = [{ listen: 'test', script: { exec: testScript.split('\n'), type: 'text/javascript' } }];
  }

  return req;
};

const folder = (name, items, description = '') => ({ name, description, item: items });

const collection = {
  info: {
    _postman_id: 'csc-backend-api-v1',
    name: 'CSC Backend API',
    description:
      'Complete Postman collection for CNC (Civic & Nomination Connect) backend.\n\n'
      + '**Setup:**\n'
      + '1. Import `CNC-Local.postman_environment.json`\n'
      + '2. Auth → Verify OTP — saves `accessToken` automatically\n'
      + '3. Protected routes use `Authorization: Bearer {{accessToken}}`\n\n'
      + '**Dev bypass:** Set `AUTH_DEV_BYPASS=true` and use idToken `dev:uid:name`\n\n'
      + '**Upload flow:** Presign → PUT to uploadUrl → Confirm → use `{{photoKey}}`',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  auth: {
    type: 'bearer',
    bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }],
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:3000/api' },
    { key: 'accessToken', value: '' },
    { key: 'refreshToken', value: '' },
    { key: 'userId', value: '' },
    { key: 'reportId', value: '' },
    { key: 'taskId', value: '' },
    { key: 'photoKey', value: '' },
    { key: 'uploadUrl', value: '' },
    { key: 'firebaseIdToken', value: 'dev:test-user-001:Test User' },
  ],
  item: [
    folder('Health', [
      makeRequest({
        name: 'Health Check',
        method: 'GET',
        route: '/health',
        auth: false,
        description: 'No auth. Returns DB connectivity status.',
      }),
    ]),

    folder('Auth', [
      makeRequest({
        name: 'Verify OTP',
        method: 'POST',
        route: '/v1/auth/verify-otp',
        auth: false,
        body: {
          phone: '+919876543210',
          idToken: '{{firebaseIdToken}}',
          name: 'Test User',
        },
        description:
          'Exchange Firebase ID token for JWT. Use `npm run firebase:test-token` for a real token, '
          + 'or `AUTH_DEV_BYPASS=true` with idToken `dev:uid:name`.',
        testScript: TOKEN_TEST_SCRIPT,
      }),
      makeRequest({
        name: 'Google Sign-In',
        method: 'POST',
        route: '/v1/auth/google',
        auth: false,
        body: {
          phone: '+919876543210',
          idToken: '{{firebaseIdToken}}',
          name: 'Test User',
        },
        testScript: TOKEN_TEST_SCRIPT,
      }),
      makeRequest({
        name: 'Apple Sign-In',
        method: 'POST',
        route: '/v1/auth/apple',
        auth: false,
        body: {
          phone: '+919876543210',
          idToken: '{{firebaseIdToken}}',
          name: 'Test User',
        },
        testScript: TOKEN_TEST_SCRIPT,
      }),
      makeRequest({
        name: 'Refresh Token',
        method: 'POST',
        route: '/v1/auth/refresh',
        auth: false,
        body: { refreshToken: '{{refreshToken}}' },
        testScript: TOKEN_TEST_SCRIPT,
      }),
      makeRequest({
        name: 'Logout',
        method: 'POST',
        route: '/v1/auth/logout',
        body: { refreshToken: '{{refreshToken}}' },
      }),
    ]),

    folder('Users', [
      makeRequest({ name: 'Get My Profile', method: 'GET', route: '/v1/users/me' }),
      makeRequest({
        name: 'Presign Profile Photo',
        method: 'POST',
        route: '/v1/users/me/presign',
        body: { contentType: 'image/jpeg', fileName: 'avatar.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Update My Profile',
        method: 'PATCH',
        route: '/v1/users/me',
        body: { name: 'Test User', ward: 'Ward 12', sectorNo: '22A' },
      }),
      makeRequest({
        name: 'Set Profile Photo (manual key)',
        method: 'PATCH',
        route: '/v1/users/me',
        body: { profilePhoto: '{{photoKey}}' },
        description: 'Optional if confirm with purpose=avatar already saved the photo.',
      }),
      makeRequest({
        name: 'Register FCM Token',
        method: 'POST',
        route: '/v1/users/me/fcm-token',
        body: { token: 'fcm-device-token-here', platform: 'android' },
      }),
      makeRequest({
        name: 'Remove FCM Token',
        method: 'DELETE',
        route: '/v1/users/me/fcm-token',
        body: { token: 'fcm-device-token-here' },
      }),
      makeRequest({ name: 'Get Public Profile', method: 'GET', route: '/v1/users/{{userId}}/public' }),
      makeRequest({
        name: '[Admin] List Users',
        method: 'GET',
        route: '/v1/users',
        query: [
          { key: 'page', value: '1' },
          { key: 'limit', value: '20' },
          { key: 'ward', value: '', disabled: true },
          { key: 'banned', value: 'false', disabled: true },
          { key: 'search', value: '', disabled: true },
        ],
      }),
      makeRequest({ name: '[Admin] Get User By ID', method: 'GET', route: '/v1/users/{{userId}}' }),
      makeRequest({
        name: '[Admin] Ban User',
        method: 'PATCH',
        route: '/v1/users/{{userId}}/ban',
        body: { reason: 'Violation of community guidelines' },
      }),
      makeRequest({ name: '[Admin] Unban User', method: 'PATCH', route: '/v1/users/{{userId}}/unban' }),
    ]),

    folder('Uploads', [
      makeRequest({
        name: 'Presign Upload (avatar)',
        method: 'POST',
        route: '/v1/uploads/presign',
        body: { purpose: 'avatar', contentType: 'image/jpeg', fileName: 'avatar.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Presign Upload (report)',
        method: 'POST',
        route: '/v1/uploads/presign',
        body: { purpose: 'report', contentType: 'image/jpeg', fileName: 'report.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Presign Upload (task)',
        method: 'POST',
        route: '/v1/uploads/presign',
        body: {
          purpose: 'task',
          contentType: 'image/jpeg',
          fileName: 'proof.jpg',
          taskId: '{{taskId}}',
        },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Confirm Upload (avatar)',
        method: 'POST',
        route: '/v1/uploads/confirm',
        body: { key: '{{photoKey}}', purpose: 'avatar' },
        description: 'Auto-saves profile photo on user record after confirm.',
      }),
      makeRequest({
        name: 'Confirm Upload (report)',
        method: 'POST',
        route: '/v1/uploads/confirm',
        body: { key: '{{photoKey}}', purpose: 'report' },
      }),
      makeRequest({
        name: 'Confirm Upload (task before photo)',
        method: 'POST',
        route: '/v1/uploads/confirm',
        body: {
          key: '{{photoKey}}',
          purpose: 'task',
          taskId: '{{taskId}}',
          photoType: 'before',
        },
      }),
      makeRequest({
        name: 'Confirm Upload (task after photo)',
        method: 'POST',
        route: '/v1/uploads/confirm',
        body: {
          key: '{{photoKey}}',
          purpose: 'task',
          taskId: '{{taskId}}',
          photoType: 'after',
        },
      }),
      makeRequest({
        name: 'Get Download URL',
        method: 'GET',
        route: '/v1/uploads/download-url',
        query: [{ key: 'key', value: '{{photoKey}}' }],
      }),
    ]),

    folder('Reports', [
      makeRequest({
        name: 'Presign Report Photo',
        method: 'POST',
        route: '/v1/reports/presign',
        body: { contentType: 'image/jpeg', fileName: 'report.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Create Report',
        method: 'POST',
        route: '/v1/reports',
        body: {
          category: 'Road Damage',
          subcategory: 'Pothole',
          latitude: 30.7333,
          longitude: 76.7794,
          address: 'Sector 17, Chandigarh',
          photoKey: '{{photoKey}}',
          description: 'Large pothole near the market',
        },
        testScript: SAVE_ID_SCRIPT('reportId', 'report.id'),
      }),
      makeRequest({
        name: 'Create Report (corroborate duplicate)',
        method: 'POST',
        route: '/v1/reports',
        body: {
          category: 'Road Damage',
          subcategory: 'Pothole',
          latitude: 30.7333,
          longitude: 76.7794,
          photoKey: '{{photoKey}}',
          corroborateDuplicateId: '{{reportId}}',
        },
      }),
      makeRequest({
        name: 'List My Reports',
        method: 'GET',
        route: '/v1/reports/mine',
        query: [
          { key: 'page', value: '1' },
          { key: 'limit', value: '20' },
          { key: 'status', value: 'PENDING', disabled: true },
        ],
      }),
      makeRequest({ name: 'Get Report By ID', method: 'GET', route: '/v1/reports/{{reportId}}' }),
      makeRequest({
        name: '[Admin] List All Reports',
        method: 'GET',
        route: '/v1/reports',
        query: [
          { key: 'page', value: '1' },
          { key: 'limit', value: '20' },
          { key: 'status', value: '', disabled: true },
          { key: 'category', value: '', disabled: true },
          { key: 'ward', value: '', disabled: true },
        ],
      }),
      makeRequest({
        name: '[Admin] Export Reports CSV',
        method: 'GET',
        route: '/v1/reports/export',
        query: [
          { key: 'status', value: 'PENDING', disabled: true },
          { key: 'dateFrom', value: '2026-01-01', disabled: true },
          { key: 'dateTo', value: '2026-12-31', disabled: true },
        ],
      }),
      makeRequest({
        name: '[Admin] Update Report Status',
        method: 'PATCH',
        route: '/v1/reports/{{reportId}}/status',
        body: {
          status: 'IN_PROGRESS',
          note: 'Assigned to field team',
          resolutionNote: null,
        },
      }),
      makeRequest({
        name: '[Admin] Batch Update Report Status',
        method: 'POST',
        route: '/v1/reports/status/batch',
        body: {
          reportIds: ['{{reportId}}'],
          status: 'RESOLVED',
          note: 'Batch resolved',
          resolutionNote: 'Issue fixed',
        },
      }),
    ]),

    folder('Tasks', [
      makeRequest({
        name: 'List Tasks',
        method: 'GET',
        route: '/v1/tasks',
        query: [
          { key: 'page', value: '1' },
          { key: 'limit', value: '20' },
          { key: 'ward', value: '', disabled: true },
          { key: 'difficulty', value: 'EASY', disabled: true },
        ],
      }),
      makeRequest({
        name: '[Admin] Create Task',
        method: 'POST',
        route: '/v1/tasks',
        body: {
          title: 'Park Cleanup Drive',
          description: 'Help clean Sector 22 park',
          ward: 'Ward 12',
          startDate: '2026-05-22',
          endDate: '2026-05-25',
          maxVolunteers: 20,
          rewardPoints: 50,
          difficulty: 'EASY',
        },
        testScript: SAVE_ID_SCRIPT('taskId', 'id'),
      }),
      makeRequest({ name: 'Get Task By ID', method: 'GET', route: '/v1/tasks/{{taskId}}' }),
      makeRequest({ name: 'Volunteer for Task', method: 'POST', route: '/v1/tasks/{{taskId}}/volunteer' }),
      makeRequest({
        name: 'Presign Before Photo',
        method: 'POST',
        route: '/v1/tasks/{{taskId}}/before-photo',
        body: { contentType: 'image/jpeg', fileName: 'before.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: 'Presign After Photo',
        method: 'POST',
        route: '/v1/tasks/{{taskId}}/after-photo',
        body: { contentType: 'image/jpeg', fileName: 'after.jpg' },
        testScript: SAVE_PRESIGN_SCRIPT,
      }),
      makeRequest({
        name: '[Admin] Update Task',
        method: 'PATCH',
        route: '/v1/tasks/{{taskId}}',
        body: { title: 'Park Cleanup Drive (Updated)', maxVolunteers: 25 },
      }),
      makeRequest({ name: '[Admin] Archive Task', method: 'PATCH', route: '/v1/tasks/{{taskId}}/archive' }),
      makeRequest({
        name: '[Admin] List Task Volunteers',
        method: 'GET',
        route: '/v1/tasks/{{taskId}}/volunteers',
      }),
      makeRequest({
        name: '[Admin] Approve Volunteer Proof',
        method: 'PATCH',
        route: '/v1/tasks/{{taskId}}/volunteers/{{userId}}/approve',
      }),
      makeRequest({
        name: '[Admin] Reject Volunteer Proof',
        method: 'PATCH',
        route: '/v1/tasks/{{taskId}}/volunteers/{{userId}}/reject',
        body: { reason: 'After photo does not match the task location' },
      }),
    ]),

    folder('Points', [
      makeRequest({ name: 'Get Points Balance', method: 'GET', route: '/v1/points/balance' }),
      makeRequest({
        name: 'Get My Point History',
        method: 'GET',
        route: '/v1/points/mine',
        query: [{ key: 'page', value: '1' }, { key: 'limit', value: '20' }],
      }),
    ]),

    folder('Leaderboard', [
      makeRequest({
        name: 'Monthly Leaderboard',
        method: 'GET',
        route: '/v1/leaderboard/monthly',
        query: [{ key: 'limit', value: '100' }],
      }),
      makeRequest({
        name: 'Monthly Leaderboard by Ward',
        method: 'GET',
        route: '/v1/leaderboard/monthly/ward/Ward%2012',
        query: [{ key: 'limit', value: '100' }],
      }),
    ]),
  ],
};

const environment = {
  id: 'csc-local-env',
  name: 'CNC Local',
  values: [
    { key: 'baseUrl', value: 'http://localhost:3000/api', enabled: true },
    { key: 'accessToken', value: '', enabled: true },
    { key: 'refreshToken', value: '', enabled: true },
    { key: 'userId', value: '', enabled: true },
    { key: 'reportId', value: '', enabled: true },
    { key: 'taskId', value: '', enabled: true },
    { key: 'photoKey', value: '', enabled: true },
    { key: 'uploadUrl', value: '', enabled: true },
    { key: 'firebaseIdToken', value: 'dev:test-user-001:Test User', enabled: true },
  ],
  _postman_variable_scope: 'environment',
};

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const collectionPath = path.join(OUT_DIR, 'CNC-API.postman_collection.json');
const envPath = path.join(OUT_DIR, 'CNC-Local.postman_environment.json');

fs.writeFileSync(collectionPath, `${JSON.stringify(collection, null, 2)}\n`);
fs.writeFileSync(envPath, `${JSON.stringify(environment, null, 2)}\n`);

console.log(`Wrote ${collectionPath}`);
console.log(`Wrote ${envPath}`);
