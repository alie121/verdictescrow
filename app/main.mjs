import { createClient } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
import { createPublicClient, http, formatEther } from 'viem';
import { baseSepolia } from 'viem/chains';

const BASE_EXPLORER = 'https://sepolia.basescan.org';
const GL_EXPLORER = 'https://explorer-studio.genlayer.com';
const SPLITTER = '0x264fEfd1B4AF4CA3BFC094eBf1ea24E45f71cbC5';
const splitterAbi = [{
  type:'function', name:'getSplits', stateMutability:'view',
  inputs:[{name:'oracle',type:'address'},{name:'fulfillment',type:'bytes32'},{name:'escrow',type:'bytes32'}],
  outputs:[{name:'',type:'tuple[]',components:[{name:'recipient',type:'address'},{name:'amount',type:'uint256'}]}],
}];
const base = createPublicClient({ chain: baseSepolia, transport: http('https://sepolia.base.org') });
const glRead = createClient({ chain: studionet });
let state = null, walletClient = null, walletAddress = null;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const short = (h) => h ? h.slice(0, 10) + '…' + h.slice(-6) : '';
const txLink = (label, chain, hash) => hash
  ? `<a class="tx" target="_blank" rel="noreferrer" href="${chain === 'GL' ? GL_EXPLORER : BASE_EXPLORER}/tx/${hash}"><span class="chain">${chain}</span> ${label} ${short(hash)}</a>` : '';

function caseHtml(id, rec) {
  const v = rec.verdict || {};
  const pct = v.split_freelancer_pct ?? 0;
  const checklist = (v.criteria_checklist || []).map((c) =>
    `<li><span class="${c.met ? 'met' : 'unmet'}">${c.met ? '✓' : '✗'}</span> ${esc(c.criterion)}</li>`).join('');
  return `<article class="case" id="case-${esc(id)}">
    <h2>${esc(id)}</h2>
    <div class="meta">escrow ${esc(rec.escrowUid || '')} · ${esc(rec.amountEth || '')} ETH locked ·
      status <b>${esc(rec.status || '')}</b> · court ${esc(state.court?.address || '')}</div>
    <div class="cols">
      <div class="box"><h4>Acceptance criteria — judge's checklist</h4><ul class="criteria">${checklist || '<li>pending</li>'}</ul></div>
      <div class="box"><h4>Settlement (executed on Alkahest)</h4>
        ${(rec.splits || []).map((s) => `<div>${esc(s.recipient)} → <b>${formatEther(BigInt(s.amountWei))} ETH</b></div>`).join('') || 'pending'}
        <div class="live" data-live="${esc(id)}">live check pending…</div>
      </div>
    </div>
    <div class="verdict">
      <div class="big">${esc(v.verdict || 'awaiting verdict')} · ${pct}% to freelancer</div>
      <div class="splitbar"><div class="free" style="width:${pct}%">${pct ? pct + '% freelancer' : ''}</div>
      <div class="cli" style="width:${100 - pct}%">${100 - pct ? (100 - pct) + '% client' : ''}</div></div>
      <p class="note">${esc(v.reasoning || '')}</p>
    </div>
    <div class="timeline">
      ${txLink('escrow', 'Base', rec.escrowTx)}${txLink('fulfillment', 'Base', rec.fulfillmentTx)}
      ${txLink('open case', 'GL', rec.openCaseTx)}${txLink('dispute filed', 'GL', rec.disputeFiledTx)}
      ${txLink('⚖️ verdict', 'GL', rec.judgeTx)}${txLink('arbitrate', 'Base', rec.arbitrateTx)}
      ${txLink('💸 settled', 'Base', rec.settlementTx)}${txLink('recorded', 'GL', rec.markSettledTx)}
    </div>
  </article>`;
}

async function load() {
  state = await (await fetch('../state.json')).json();
  document.getElementById('cases').innerHTML =
    Object.entries(state.cases).map(([id, rec]) => caseHtml(id, rec)).join('');
  refreshLive();
}

async function refreshLive() {
  if (!state) return;
  for (const [id, rec] of Object.entries(state.cases)) {
    const el = document.querySelector(`[data-live="${id}"]`);
    try {
      const [caseJson, splits] = await Promise.all([
        glRead.readContract({ address: state.court.address, functionName: 'get_case', args: [id] }),
        base.readContract({ address: SPLITTER, abi: splitterAbi, functionName: 'getSplits',
          args: [rec.oracle, rec.fulfillmentUid, rec.escrowUid] }),
      ]);
      const onchain = JSON.parse(caseJson);
      el.textContent = `live: court status=${onchain.status}, verdict=${onchain.verdict?.verdict} ${onchain.verdict?.split_freelancer_pct}% · ` +
        `Alkahest splits=${splits.map((s) => formatEther(s.amount) + ' ETH→' + short(s.recipient)).join(', ')}`;
    } catch (e) { el.textContent = 'live check unavailable in this browser — verify with: node scripts/smoke.mjs'; }
  }
}

document.getElementById('refresh').onclick = refreshLive;
document.getElementById('connect').onclick = async () => {
  const note = document.getElementById('wallet-note');
  if (!window.ethereum) { note.textContent = 'No browser wallet found — read-only mode.'; return; }
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  walletAddress = accounts[0];
  walletClient = createClient({ chain: studionet, account: walletAddress, provider: window.ethereum });
  await walletClient.connect('studionet');
  note.textContent = 'Connected: ' + walletAddress;
};

async function courtWrite(functionName, args) {
  const status = document.getElementById('f-status');
  if (!walletClient) { status.textContent = 'Connect a wallet first.'; return; }
  status.textContent = functionName + ' submitted — waiting for validator consensus…';
  const hash = await walletClient.writeContract({ address: state.court.address, functionName, args });
  status.innerHTML = `tx <a target="_blank" href="${GL_EXPLORER}/tx/${hash}">${short(hash)}</a> — finalizing…`;
  await walletClient.waitForTransactionReceipt({ hash, waitUntil: 'finalized', interval: 4000, retries: 90 });
  status.textContent = functionName + ' finalized.';
  load();
}
document.getElementById('f-submit').onclick = () => courtWrite('submit_evidence', [
  document.getElementById('f-case').value, document.getElementById('f-side').value,
  document.getElementById('f-evidence').value]);
document.getElementById('f-judge').onclick = () =>
  courtWrite('judge', [document.getElementById('f-case').value]);

load();
