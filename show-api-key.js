#!/usr/bin/env node

// Script to display the default admin API key
const { readApiKeys } = require("./api/api-keys.js");

const keys = readApiKeys();
const adminKey = keys.find((k) => k.scope.includes("admin"));

if (adminKey) {
  console.log("\n========================================");
  console.log("🔑 DEFAULT ADMIN API KEY");
  console.log("========================================\n");
  console.log("Key:    ", adminKey.key);
  console.log("Name:   ", adminKey.name);
  console.log("Scopes: ", adminKey.scope.join(", "));
  console.log("\n========================================");
  console.log("💡 Copy this key and paste it in the");
  console.log("   dashboard to connect and manage APIs");
  console.log("========================================\n");
} else {
  console.log("❌ No admin key found. Run the server once to generate it.");
}
