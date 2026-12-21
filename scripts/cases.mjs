// Seeded demo cases. The parties are played by three distinct role wallets
// (see lib.mjs); the escrow, verdict and settlement are real testnet actions.
import { parseEther } from 'viem';

export const CASES = {
  'case-a-coffee-copy': {
    amount: parseEther('0.004'),
    jobSpec:
      'Write landing-page copy for "Kopi Pagi", an Indonesian coffee-bean subscription: ' +
      'one headline (max 8 words), one sub-headline (max 20 words), and exactly three ' +
      'feature bullets. Tone: warm and playful. Each bullet must name a concrete benefit.',
    criteria: [
      'Headline is at most 8 words',
      'Sub-headline is at most 20 words',
      'Exactly three feature bullets, each naming a concrete benefit',
      'Tone is warm and playful, mentioning fresh-roasted beans delivered monthly',
      'Copy states the subscription price',
    ],
    deliverableUrl: 'https://example.com/kopi-pagi/landing-copy-v1',
    freelancerEvidence:
      'Delivered landing copy at https://example.com/kopi-pagi/landing-copy-v1 . ' +
      'Headline (6 words): "Fresh Beans, Zero Morning Drama, Always". ' +
      'Sub-headline (14 words): "Small-batch Indonesian beans, roasted to order and ' +
      'delivered monthly to your door, still smelling like the roastery." ' +
      'Feature bullets: (1) "Roasted 48 hours before shipping, so every cup tastes ' +
      'like the first"; (2) "Pause or skip any month in one tap, no lock-in and no ' +
      'awkward phone calls"; (3) "Farmers in Gayo and Toraja earn a published ' +
      'premium on every bag". All copy is warm and playful and mentions fresh-roasted ' +
      'beans delivered monthly. The client never gave me a price figure to publish, ' +
      'so I left a clearly marked price placeholder rather than inventing one.',
    clientEvidence:
      'I dispute full payment. The copy itself is good and on-tone, and the headline, ' +
      'sub-headline and three benefit bullets are all there. But the acceptance ' +
      'criteria required the copy to state the subscription price, and the delivered ' +
      'page only has a placeholder where the price should be. I should not pay in ' +
      'full for a landing page I cannot launch as-is.',
  },
  'case-b-blog-post': {
    amount: parseEther('0.003'),
    jobSpec:
      'Write a 500-word blog post explaining how GenLayer Intelligent Contracts use ' +
      'validator consensus to judge subjective outcomes. Cite at least three sources ' +
      'with URLs. Audience: Ethereum developers new to GenLayer.',
    criteria: [
      'Post is at least 450 words',
      'Explains validator consensus / equivalence principle for subjective outcomes',
      'Cites at least three sources with URLs',
      'Written for Ethereum developers new to GenLayer',
    ],
    deliverableUrl: 'https://example.com/blog/genlayer-intro-draft',
    freelancerEvidence:
      'Delivered draft at https://example.com/blog/genlayer-intro-draft . Full text: ' +
      '"GenLayer is a new blockchain that uses AI. Smart contracts on GenLayer can ' +
      'talk to the internet and make decisions. This is useful for many applications ' +
      'like prediction markets and games. Validators check the work. In the future ' +
      'many developers will build on GenLayer because AI is the future of crypto." ' +
      'I kept it short and punchy for readability and did not add citations because ' +
      'the claims are common knowledge.',
    clientEvidence:
      'I dispute any payment. The deliverable is about 60 words against a 500-word ' +
      'brief, contains no cited sources at all, never explains the equivalence ' +
      'principle or how validator consensus judges subjective outcomes, and is ' +
      'generic marketing text rather than a post for Ethereum developers. None of ' +
      'the acceptance criteria are met.',
  },
};
