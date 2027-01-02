// Finds the pictures behind a Google Photos share link, so a ski day can show them without storing
// them. Google's picture addresses change, so the app asks again each time; answers are cached for
// 30 minutes. Only Google Photos links are ever fetched, including after redirects.
const HOSTS = new Set(['photos.app.goo.gl', 'photos.google.com'])
const MAX = 24

const reply = (body: unknown, status: number, cache: string) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } })

function allowed(u: string): URL | null {
  try {
    const x = new URL(u)
    return x.protocol === 'https:' && HOSTS.has(x.hostname) && !x.port && !x.username ? x : null
  } catch { return null }
}

/** Picture addresses (without a size) on a share page: everything in it, or else the preview picture. */
export function picturesIn(html: string): string[] {
  const all = [...html.matchAll(/"(https:\/\/lh3\.googleusercontent\.com\/pw\/[\w-]+)(?:=[\w-]*)?",\d+,\d+/g)].map((m) => m[1])
  const og = html.match(/<meta[^>]+property="og:image"[^>]+content="(https:\/\/lh3\.googleusercontent\.com\/[\w/-]+)/)?.[1]
  return [...new Set(all.length ? all : og ? [og] : [])].slice(0, MAX)
}

export async function GET(request: Request): Promise<Response> {
  let url = allowed(new URL(request.url).searchParams.get('u') ?? '')
  if (!url) return reply({ error: 'Not a Google Photos link' }, 400, 'no-store')
  try {
    for (let hop = 0; hop < 5; hop++) {
      const r: Response = await fetch(url, {
        redirect: 'manual', signal: AbortSignal.timeout(8000),
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; SkiBase link preview)', 'accept-language': 'en' },
      })
      const to = r.headers.get('location')
      if (r.status >= 300 && r.status < 400 && to) {
        url = allowed(new URL(to, url).href)
        if (!url) return reply({ error: 'This link is not shared' }, 404, 'no-store')
        continue
      }
      if (!r.ok) return reply({ error: 'This link is not shared' }, 404, 'no-store')
      const photos = picturesIn(await r.text())
      return photos.length ? reply({ photos }, 200, 'public, max-age=600, s-maxage=1800') : reply({ error: 'No pictures found' }, 404, 'no-store')
    }
  } catch { /* fall through */ }
  return reply({ error: 'Google Photos did not answer' }, 502, 'no-store')
}
