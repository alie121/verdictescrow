// Shared helpers for VerdictEscrow scripts.
// Keys are read at runtime from local key files and never printed or committed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWalletClient, http, stringToHex, hexToString, formatEther } from 'viem';
import { privateKeyToAccount, generatePrivateKey, nonceManager } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import { makeClient } from 'alkahest-ts';
import { createClient, createAccount, isSuccessful } from 'genlayer-js';
import { studionet, studioDevnet } from 'genlayer-js/chains';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const AGENT_ADDRESS = '0x08520fAbA9f69A53B4d52812afd3cc19C15CEb38';
export const BASE_SEPOLIA_RPC = process.env.BASE_SEPOLIA_RPC || 'https://sepolia.base.org';
export const BASE_EXPLORER = 'https://sepolia.basescan.org';

const GENLAYER_NETWORKS = {
  studionet: { chain: studionet, explorer: 'https://explorer-studio.genlayer.com' },
  studioDevnet: { chain: studioDevnet, explorer: 'https://explorer-studio-dev.genlayer.com' },
};
export const GENLAYER_NETWORK = process.env.GENLAYER_NETWORK || 'studionet';
export const genlayerChain = GENLAYER_NETWORKS[GENLAYER_NETWORK].chain;
export const GENLAYER_EXPLORER = GENLAYER_NETWORKS[GENLAYER_NETWORK].explorer;

// --------------------------------------------------------------------- state
const STATE_PATH = path.join(ROOT, 'state.json');
export function loadState() {
  if (!fs.existsSync(STATE_PATH)) return { court: null, roles: {}, cases: {} };
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}
export function saveState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}
export function getCase(state, caseId) {
  if (!state.cases[caseId]) state.cases[caseId] = { caseId };
  return state.cases[caseId];
}

// -------------------------------------------------------------------- wallets
function readAgentKey() {
  const candidates = [
    process.env.AGENT_KEY_FILE,
    '/home/hatch/.local/share/open-math/my-agent.key',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf8').trim();
      return raw.startsWith('0x') ? raw : '0x' + raw;
    }
  }
  throw new Error('agent key file not found; set AGENT_KEY_FILE');
}

const SECRETS_DIR = path.join(ROOT, '.secrets');
const ROLES_PATH = path.join(SECRETS_DIR, 'roles.json');

/** Three distinct role wallets so no party can settle unilaterally:
 *  client = the funded agent wallet; freelancer + oracle/relayer are
 *  demo role keys generated locally into .secrets/ (gitignored, mode 600). */
export function roleAccounts() {
  const client = privateKeyToAccount(readAgentKey(), { nonceManager });
  if (client.address.toLowerCase() !== AGENT_ADDRESS.toLowerCase()) {
    throw new Error(`signer mismatch: ${client.address} != ${AGENT_ADDRESS}`);
  }
  let roles;
  if (fs.existsSync(ROLES_PATH)) {
    roles = JSON.parse(fs.readFileSync(ROLES_PATH, 'utf8'));
  } else {
    fs.mkdirSync(SECRETS_DIR, { recursive: true, mode: 0o700 });
    roles = { freelancer: generatePrivateKey(), oracle: generatePrivateKey() };
    fs.writeFileSync(ROLES_PATH, JSON.stringify(roles), { mode: 0o600 });
  }
  return {
    client,
    freelancer: privateKeyToAccount(roles.freelancer, { nonceManager }),
    oracle: privateKeyToAccount(roles.oracle, { nonceManager }),
  };
}

export function roleAddresses() {
  const a = roleAccounts();
  return { client: a.client.address, freelancer: a.freelancer.address, oracle: a.oracle.address };
}

// ------------------------------------------------------------------ Alkahest
export function alkahest(account) {
  return makeClient(
    createWalletClient({ account, chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) }),
  );
}

/** The natural-language agreement pinned into the escrow demand (opaque bytes
 *  for the splitter; the oracle reads it back when judging). */
export function encodeAgreement(agreement) {
  return stringToHex(JSON.stringify(agreement));
}
export function decodeAgreement(dataHex) {
  return JSON.parse(hexToString(dataHex));
}

// ------------------------------------------------------------------ GenLayer
export function genlayer(account) {
  const key = account === 'client' ? readAgentKey() : null;
  const acct = key ? createAccount(key) : createAccount(account);
  return createClient({ chain: genlayerChain, account: acct });
}

export function genlayerForRole(role) {
  if (role === 'client') return genlayer('client');
  const roles = JSON.parse(fs.readFileSync(ROLES_PATH, 'utf8'));
  return genlayer(roles[role]);
}

async function feesFor(client, write) {
  // Fee-charging Studio (v0.123+) requires fees; gasless Studionet rejects
  // estimation. Detect by trying, never assume from the network name.
  try {
    const estimate = await client.estimateTransactionFeesForWrite(write);
    if (estimate && estimate.distribution) {
      return { distribution: estimate.distribution, feeValue: estimate.feeValue };
    }
  } catch { /* gasless network */ }
  return undefined;
}

export async function courtWrite(client, address, functionName, args) {
  const write = { address, functionName, args };
  const fees = await feesFor(client, write);
  const hash = await client.writeContract(fees ? { ...write, fees } : write);
  const tx = await client.waitForTransactionReceipt({
    hash, waitUntil: 'finalized', interval: 4000, retries: 90,
  });
  if (!isSuccessful(tx)) {
    throw new Error(`${functionName} failed: ${tx.statusName}/${tx.txExecutionResultName} tx=${hash}`);
  }
  return hash;
}

export async function courtRead(client, address, functionName, args = []) {
  return client.readContract({ address, functionName, args });
}

export { formatEther };
export function log(obj) { console.log(JSON.stringify(obj)); }
