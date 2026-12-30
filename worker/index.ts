import {
  onRequest as onAiOther,
  onRequestPost as onAiPost,
} from '../functions/api/ai';
import {
  onRequest as onRouteOther,
  onRequestPost as onRoutePost,
} from '../functions/api/route';

interface WorkerEnv {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  GEMINI_API_KEY?: string;
  GEMINI_API_KEYS?: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
  ORS_API_KEY?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (pathname === '/api/ai') {
      if (request.method === 'POST') {
        return onAiPost({ request, env });
      }
      return onAiOther();
    }

    if (pathname === '/api/route') {
      if (request.method === 'POST') {
        return onRoutePost({ request, env });
      }
      return onRouteOther();
    }

    return env.ASSETS.fetch(request);
  },
};
