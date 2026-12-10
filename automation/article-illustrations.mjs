import { illustrationFor } from './illustrations.mjs';

const subjects = {
  'abhijit-gangopadhyay-dies': 'judiciary',
  'allied-health-registration-rollout': 'health',
  'assam-elephant-harvest': 'biodiversity',
  'delhi-untreated-waste-deadline': 'sanitation',
  'frontier-nagaland-interim-council': 'federalism',
  'ganga-water-treaty-expiry': 'water',
  'heritage-monuments-private-partnerships': 'policy-review',
  'india-canada-energy-dialogue': 'energy',
  'india-fiscal-deficit-october-2026': 'budgets',
  'india-gdp-july-september-2026': 'statistics',
  'india-steel-output-and-spot-prices': 'manufacturing',
  'india-womens-quota-next-steps': 'parliament',
  'ladakh-eight-council-election-results': 'elections',
  'modi-canada-december-visit': 'trade',
  'ongc-sunil-kumar-appointment': 'energy',
  'ramgarh-crash-toll-road-checks': 'roads',
  'sikkim-lepcha-cane-bridges': 'disaster-response',
  'telangana-jagtial-health-response': 'health',
  'ugc-equity-regulations-review': 'education',
};

export function articleIllustration(brief) {
  if (Object.hasOwn(subjects, brief.slug)) return subjects[brief.slug];
  if (/\b(?:cyclone|cyclonic storm)\b/i.test(brief.en.title)) return 'weather';
  const art = illustrationFor({id:brief.slug,title:brief.en.title});
  return art.id === 'year-in-review' ? null : art.id;
}
