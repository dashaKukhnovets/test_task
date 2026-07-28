#!/usr/bin/env ts-node
/**
 * Triggers Service A's fetch endpoint, which also upserts into MongoDB.
 */
import axios from 'axios';

const SERVICE_A_URL = process.env['SERVICE_A_URL'] ?? 'http://localhost:3000/api';

async function waitForService(retries = 30): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await axios.get(`${SERVICE_A_URL}/health`);
      return;
    } catch {
      console.log(`Waiting for Service A... (${i + 1}/${retries})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('Service A not available');
}

async function seed(): Promise<void> {
  console.log('Starting seed...');
  await waitForService();

  const fetchResult = await axios.post(`${SERVICE_A_URL}/data/fetch`);
  console.log(`Fetched and imported ${fetchResult.data.totalRecords} characters`);
  console.log('Seed completed successfully');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
