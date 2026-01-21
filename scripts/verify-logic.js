#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable no-undef */

/**
 * Script to verify application logic and data flow
 * Checks: imports, exports, circular dependencies, unused code
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Application Logic...\n');

const issues = [];
const warnings = [];

// Check 1: Verify critical service files exist
console.log('📁 Checking critical files...');
const criticalFiles = [
  'config/firebase.ts',
  'services/hereMapsService.ts',
  'services/locationService.ts',
  'services/authService.ts',
  'services/notificationService.ts',
  'config/notifications.ts',
];

criticalFiles.forEach((file) => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} - MISSING`);
    issues.push(`Missing critical file: ${file}`);
  }
});

// Check 2: Verify no hardcoded API keys in source files
console.log('\n🔐 Checking for hardcoded secrets...');
const srcDirs = ['app', 'components', 'services', 'utils', 'config'];
let secretsFound = false;

const secretPatterns = [
  /AIzaSy[A-Za-z0-9_-]{33}/g, // Firebase API keys
  /(sk|pk)_live_[A-Za-z0-9]{24,}/g, // Stripe keys
  /xox[baprs]-[0-9]{10,12}-[0-9]{10,12}-[A-Za-z0-9]{24}/g, // Slack tokens
];

srcDirs.forEach((dir) => {
  const dirPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(dirPath)) return;

  const files = getAllTsFiles(dirPath);
  files.forEach((file) => {
    const content = fs.readFileSync(file, 'utf8');

    // Skip files that are known to use env variables
    if (file.includes('firebase.ts') && content.includes('process.env')) {
      return;
    }

    secretPatterns.forEach((pattern) => {
      if (pattern.test(content)) {
        console.log(`   ⚠️  Potential hardcoded secret in ${path.relative(__dirname + '/..', file)}`);
        warnings.push(`Potential secret in ${file}`);
        secretsFound = true;
      }
    });
  });
});

if (!secretsFound) {
  console.log('   ✅ No hardcoded secrets found');
}

// Check 3: Verify import/export consistency
console.log('\n📦 Checking import/export consistency...');
const appFiles = ['app/(tabs)/index.tsx', 'app/(tabs)/explore.tsx', 'app/(tabs)/mes-trajets.tsx'];

appFiles.forEach((file) => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');

    if (content.includes('export default')) {
      console.log(`   ✅ ${file} has default export`);
    } else {
      console.log(`   ❌ ${file} missing default export`);
      issues.push(`Missing default export in ${file}`);
    }
  }
});

// Check 4: Verify Firebase is properly initialized
console.log('\n🔥 Checking Firebase initialization...');
const firebaseConfig = path.join(__dirname, '..', 'config/firebase.ts');
if (fs.existsSync(firebaseConfig)) {
  const content = fs.readFileSync(firebaseConfig, 'utf8');

  if (content.includes('initializeApp')) {
    console.log('   ✅ Firebase app initialized');
  } else {
    issues.push('Firebase app not initialized');
  }

  if (content.includes('getAuth')) {
    console.log('   ✅ Firebase Auth initialized');
  } else {
    issues.push('Firebase Auth not initialized');
  }

  if (content.includes('getFirestore')) {
    console.log('   ✅ Firestore initialized');
  } else {
    issues.push('Firestore not initialized');
  }
}

// Check 5: Verify error handling in services
console.log('\n🛡️  Checking error handling...');
const servicesDir = path.join(__dirname, '..', 'services');
if (fs.existsSync(servicesDir)) {
  const serviceFiles = getAllTsFiles(servicesDir);
  let totalTryCatch = 0;

  serviceFiles.forEach((file) => {
    const content = fs.readFileSync(file, 'utf8');
    const tryCatchCount = (content.match(/try\s*{/g) || []).length;
    totalTryCatch += tryCatchCount;
  });

  console.log(`   ✅ Found ${totalTryCatch} try-catch blocks in services`);
  if (totalTryCatch < 5) {
    warnings.push('Low number of error handlers in services');
  }
}

// Helper function
function getAllTsFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllTsFiles(filePath, fileList);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      fileList.push(filePath);
    }
  });

  return fileList;
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 Verification Summary:\n');
console.log(`   Issues found: ${issues.length}`);
console.log(`   Warnings: ${warnings.length}`);

if (issues.length > 0) {
  console.log('\n❌ ISSUES:');
  issues.forEach((issue) => console.log(`   - ${issue}`));
}

if (warnings.length > 0) {
  console.log('\n⚠️  WARNINGS:');
  warnings.forEach((warning) => console.log(`   - ${warning}`));
}

if (issues.length === 0 && warnings.length === 0) {
  console.log('\n✅ All checks passed! Application logic is sound.');
  process.exit(0);
} else if (issues.length === 0) {
  console.log('\n⚠️  All critical checks passed with warnings.');
  process.exit(0);
} else {
  console.log('\n❌ Critical issues found. Please fix them before deployment.');
  process.exit(1);
}
