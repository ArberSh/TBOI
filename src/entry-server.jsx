import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';

export async function render(path) {
  let failure = null;
  const { prelude } = await prerender(
    <StaticRouter location={path}><AppRoutes /></StaticRouter>,
    // Keeps large pages inline instead of moving them into script-revealed blocks.
    { progressiveChunkSize: Infinity, onError: (err) => { failure ??= err; } },
  );
  const html = await new Response(prelude).text();
  if (failure) throw failure;
  return html;
}
