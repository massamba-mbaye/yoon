#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable expo/no-dynamic-env-var */

/**
 * Test script to verify all environment variables are properly loaded
 * Run with: node scripts/test-env-vars.js
 */

// Load environment variables from .env file
require('dotenv').config();

console.log('🔍 Testing Environment Variables...\n');

const requiredVars = [
  'EXPO_PUBLIC_HERE_MAPS_API_KEY',
  'EXPO_PUBLIC_FIREBASE_API_KEY',
  'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'EXPO_PUBLIC_FIREBASE_APP_ID',
];

let allPresent = true;
let warnings = [];

requiredVars.forEach((varName) => {
  const value = process.env[varName];

  if (!value) {
    console.log(`❌ ${varName}: NOT SET`);
    allPresent = false;
  } else if (value.includes('your_') || value.includes('your-')) {
    console.log(`⚠️  ${varName}: SET (but appears to be placeholder)`);
    warnings.push(varName);
  } else {
    console.log(`✅ ${varName}: SET (${value.substring(0, 10)}...)`);
  }
});

console.log('\n📊 Summary:');
console.log(`   Total variables: ${requiredVars.length}`);
console.log(`   Configured: ${requiredVars.length - warnings.length - (allPresent ? 0 : 1)}`);
console.log(`   Placeholders: ${warnings.length}`);
console.log(`   Missing: ${allPresent ? 0 : 1}`);

if (!allPresent) {
  console.log('\n❌ FAILED: Some environment variables are missing!');
  console.log('   Please check your .env file.');
  process.exit(1);
}

if (warnings.length > 0) {
  console.log('\n⚠️  WARNING: Some variables appear to be placeholders.');
  console.log('   Make sure to replace them with actual values.');
  process.exit(0);
}

console.log('\n✅ SUCCESS: All environment variables are properly configured!');
process.exit(0);
