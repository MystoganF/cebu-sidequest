/* oxlint-disable react/only-export-components */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';

export { enrichedSpots, resolveSpotImage, type ResolvedSpotImage } from './data/enrichedSpots';
export { allGuides } from './data/guides';
export { ALL_ZONE_SLUGS, ZONE_PAGE_META } from './data/zones/zoneMeta';
export { BUDGET_LABELS, TRANSPO_LABELS, ZONE_LABELS } from './lib/matcher';

export function renderRoute(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>
  );
}
