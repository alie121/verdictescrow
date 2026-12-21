# On-chain proof — VerdictEscrow

Executed 21 Dec 2026 on Base Sepolia (84532) + GenLayer Studionet (61999). Testnets only.

## Court contract

- Address: `0xD8771c102d3F76581fFD40F09ec11977435a7fbb`
- Deploy tx (finalized): https://explorer-studio.genlayer.com/tx/0x26a7703dc39a2816596d7968c67d62d191f37019c923a679a225c07341fc2336
- Roles: client `0x08520fAbA9f69A53B4d52812afd3cc19C15CEb38`, freelancer `0x63B1d7d784a5188b6B3637590fa2A4924ddfaac7`, oracle/relayer `0x7fa88C8FA1F6768a7409ba8a3Cc7D41d1F64F6d8`

## case-a-coffee-copy — verdict: split (75% to freelancer)

- Escrow: 0.004 ETH, UID `0xda8e770f276a0e5608552f4e6c7611c4af44c0fc1287e96f932795ccd7224203`, tx https://sepolia.basescan.org/tx/0x02c73d4fec72c2d4ea5746b4b6420eca5ecdcc66587d8d7f1dabb4561f0ebcfe
- Fulfillment (StringObligation via splitter): UID `0xf4584b9dd88b1cf367d3b3b0777e925a48a977b14997a660286bd27a15ddc73f`, tx https://sepolia.basescan.org/tx/0x07b521348800b86931976de49c747b2f0be2ade9f2f6596f347b33b38bbee5f2
- Open case (GenLayer): https://explorer-studio.genlayer.com/tx/0x714b7b598a90d702e523af86b8b39839904bae8e7dac5a71703540b6de1891e9
- Freelancer evidence: https://explorer-studio.genlayer.com/tx/0xd03605e268bf678b6f6deb38e09d7a27f8e49fd6e346c6bc1e8e44b287cf0564
- Client dispute: https://explorer-studio.genlayer.com/tx/0x9179b76ce5a97bac482465ccd5157c8072731ac443c76fff491cbceca60132ac
- Judge verdict (finalized): https://explorer-studio.genlayer.com/tx/0xa0ab2f42049015bd815de4be43d14b3d4d320a638be7addc448cdf3253a475a2
  > Four of five acceptance criteria are met: the copy meets both word limits, includes exactly three concrete-benefit bullets, and uses a warm, playful tone while describing freshly roasted beans delivered monthly. The price placeholder does not state the subscription price, so that criterion remains unmet even though the client did not supply a figure; 75% reflects the substantial work delivered.
- Arbitrate splitter with verdict split: https://sepolia.basescan.org/tx/0x23d2232a7cfcb861052c3d115264a2cd784f76e067635f5c94f276ffd8723799
- Settlement collectAndDistribute: https://sepolia.basescan.org/tx/0xe627913065b2a79559e639592ba8a7d64fc09423e672c59b8be86a8142bd00bd
- Balance deltas at settlement: client +0.001 ETH, freelancer +0.003 ETH
- Settlement recorded in court: https://explorer-studio.genlayer.com/tx/0x7fc399091a53968744120c805fe2f104c32eacf32520b87c7339aa28f270604d

## case-b-blog-post — verdict: refund (0% to freelancer)

- Escrow: 0.003 ETH, UID `0x56b809200f23870e79040e32eb98710c9f1ba5975113f5d4439b88431f1ecacd`, tx https://sepolia.basescan.org/tx/0x9f150b81c37af74d192d9f9b69909b9d878c051d9bca199afb6ba1057cf780d1
- Fulfillment (StringObligation via splitter): UID `0x1fb16052b22a543ea77d3707fa0115e4211d0a824775176154166d7ed0cbbb4e`, tx https://sepolia.basescan.org/tx/0x9fc49e52aae9f4d5ea949f830d2cf2d81e7dd6c5f56feaf3ae1b644ec254cad2
- Open case (GenLayer): https://explorer-studio.genlayer.com/tx/0x5a4a9cf3f617cd3ebd9145963a76853623dd988434824bb9e89fc0b4f34a7131
- Freelancer evidence: https://explorer-studio.genlayer.com/tx/0xfa19ac4fc69927ca1e6f6f70769549878795981ed30bf6fd6cc7c2457442d764
- Client dispute: https://explorer-studio.genlayer.com/tx/0xd4efaeb7ae3c9fd30dbd3fcaaa732c70b54f760374f2677b4b5196e003bb3ca7
- Judge verdict (finalized): https://explorer-studio.genlayer.com/tx/0xe6221183bcf7ffae0226557c4f65ebe1f199a67687ac33d549f5273ae692ac25
  > The delivered draft is roughly 60 words against a 450-word minimum, contains zero cited sources, does not explain validator consensus or the equivalence principle for subjective outcomes, and is generic marketing copy rather than content written for Ethereum developers new to GenLayer. No acceptance criterion is met, so the client's dispute is fully supported.
- Arbitrate splitter with verdict split: https://sepolia.basescan.org/tx/0xd0571ffde478ed0b0b5fe3e1560bce853315c321dbb57dc64c5eafb65f08e757
- Settlement collectAndDistribute: https://sepolia.basescan.org/tx/0x2436f54893c65192044497a609c60ccceaa85d17076791dd7ca15da89d624066
- Balance deltas at settlement: client +0.003 ETH, freelancer +0 ETH
- Settlement recorded in court: https://explorer-studio.genlayer.com/tx/0x3dac8e8af955f4cc2375dab496e56d39618fdd25f6dc66ab0575f4881a71f949

Verify anytime: `node scripts/smoke.mjs` re-reads the live verdicts and Alkahest splits and compares them to state.json.
