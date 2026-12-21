// Fund the freelancer + oracle role wallets with a little Base Sepolia gas
// from the client (agent) wallet. Idempotent: tops up only below threshold.
import { createPublicClient, createWalletClient, http, parseEther, formatEther } from 'viem';
import { baseSepolia } from 'viem/chains';
import { roleAccounts, loadState, saveState, BASE_SEPOLIA_RPC, log } from './lib.mjs';

const accounts = roleAccounts();
const pub = createPublicClient({ chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });
const wallet = createWalletClient({ account: accounts.client, chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });

const state = loadState();
state.roles = {
  client: accounts.client.address,
  freelancer: accounts.freelancer.address,
  oracle: accounts.oracle.address,
};
saveState(state);
log({ roles: state.roles });

for (const role of ['freelancer', 'oracle']) {
  const address = accounts[role].address;
  const balance = await pub.getBalance({ address });
  log({ role, address, balanceEth: formatEther(balance) });
  if (balance < parseEther('0.0012')) {
    const hash = await wallet.sendTransaction({ to: address, value: parseEther('0.0015') });
    await pub.waitForTransactionReceipt({ hash });
    log({ role, fundedTx: hash, amountEth: '0.0015' });
  }
}
const clientBalance = await pub.getBalance({ address: accounts.client.address });
log({ clientBalanceEth: formatEther(clientBalance) });
