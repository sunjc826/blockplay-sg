import { parsePlanData, type PlanData } from '../game/level-plan-data';
import { validReviewToken } from './level-review-cloud';

export const planEndpoint = () => '/api/level-plans' + (new URLSearchParams(window.location.search).has('reviewCloudTest') ? '/verification' : '');
/** The plan drawings pushed to the board. One that does not parse is left out, so a bad push cannot break the page. */
export async function fetchBoardPlans(options: { token: string; endpoint: string; signal?: AbortSignal; request?: typeof fetch }): Promise<PlanData[]> {
  const { token, endpoint, signal, request = fetch } = options;
  if (!validReviewToken(token)) return [];
  const response = await request(endpoint, { cache: 'no-store', signal, headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`Board plans ${response.status}`);
  const data: unknown = await response.json(), rows = data && typeof data === 'object' && Array.isArray((data as { plans?: unknown }).plans) ? (data as { plans: unknown[] }).plans : [];
  return rows.flatMap(row => { try { return [parsePlanData((row as { plan?: unknown })?.plan)]; } catch { return []; } });
}
