'use strict';

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const env = require('./env');
const logger = require('./logger');

let initialized = false;

const resolveServiceAccountPath = (serviceAccountPath) => {
  const resolved = path.isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : path.resolve(process.cwd(), serviceAccountPath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Firebase service account file not found: ${resolved}`);
  }

  return resolved;
};

const initFirebase = () => {
  if (initialized) return admin;

  const { firebase } = env;

  if (firebase.serviceAccountPath) {
    const resolvedPath = resolveServiceAccountPath(firebase.serviceAccountPath);
    const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: firebase.projectId || serviceAccount.project_id,
    });
    initialized = true;
    logger.info('Firebase Admin initialized', {
      projectId: serviceAccount.project_id,
      serviceAccountPath: resolvedPath,
    });
    return admin;
  }

  if (firebase.projectId && firebase.clientEmail && firebase.privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: firebase.projectId,
        clientEmail: firebase.clientEmail,
        privateKey: firebase.privateKey,
      }),
    });
    initialized = true;
    logger.info('Firebase Admin initialized from env credentials');
    return admin;
  }

  logger.warn(
    'Firebase credentials not configured — auth endpoints require AUTH_DEV_BYPASS=true for local testing',
  );
  return null;
};

const verifyFirebaseIdToken = async (idToken) => {
  const app = initFirebase();
  if (!app) {
    throw new Error('Firebase is not configured');
  }
  return app.auth().verifyIdToken(idToken);
};

const isFirebaseConfigured = () => {
  const { firebase } = env;
  return Boolean(
    firebase.serviceAccountPath
    || (firebase.projectId && firebase.clientEmail && firebase.privateKey),
  );
};

module.exports = {
  initFirebase,
  verifyFirebaseIdToken,
  isFirebaseConfigured,
  admin,
};
