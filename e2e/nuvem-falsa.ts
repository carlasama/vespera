import type { BrowserContext, Request, Route } from '@playwright/test';

/**
 * Um Supabase de mentira, em memória, para os testes: login por código e as 4 tabelas,
 * com as mesmas regras do SQL (dono da linha, a mudança mais recente vence, um hábito ativo).
 * Vários "celulares" (contextos do navegador) podem usar a mesma nuvem.
 */
export const ENDERECO_NUVEM = 'https://nuvem-de-teste.supabase.co';
export const CODIGO_CERTO = '123456';

type Linha = Record<string, unknown> & { user_id: string; updated_at: string; changed_at: string };
const CHAVES: Record<string, string> = { profiles: 'user_id', habits: 'id', prep_items: 'id', day_logs: 'id' };

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

export class NuvemFalsa {
  tabelas: Record<string, Map<string, Linha>> = {
    profiles: new Map(),
    habits: new Map(),
    prep_items: new Map(),
    day_logs: new Map(),
  };
  usuarios = new Map<string, string>();
  codigosPedidos: string[] = [];
  private ultimo = Date.now();

  async ligar(contexto: BrowserContext): Promise<void> {
    await contexto.route(`${ENDERECO_NUVEM}/**`, (r) => this.responder(r));
  }

  linhas(tabela: string): Linha[] {
    return [...this.tabelas[tabela]!.values()];
  }

  /** Hora do servidor, sempre crescente (changed_at). */
  private agora(): string {
    this.ultimo = Math.max(Date.now(), this.ultimo + 1);
    return new Date(this.ultimo).toISOString().replace('Z', '+00:00');
  }

  private async responder(route: Route): Promise<void> {
    const req = route.request();
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'access-control-allow-headers': req.headers()['access-control-request-headers'] ?? '*',
      'access-control-expose-headers': '*',
    };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const json = (status: number, corpo?: unknown) =>
      route.fulfill({
        status,
        headers: { ...cors, 'content-type': 'application/json' },
        body: corpo === undefined ? '' : JSON.stringify(corpo),
      });

    const url = new URL(req.url());
    const caminho = url.pathname;
    const corpo = req.postDataJSON?.() as Record<string, unknown> | Record<string, unknown>[] | undefined;

    // ---------- Login ----------
    if (caminho === '/auth/v1/otp') {
      this.codigosPedidos.push(String((corpo as Record<string, unknown>).email));
      return json(200, {});
    }
    if (caminho === '/auth/v1/verify') {
      const { email, token } = corpo as { email: string; token: string };
      if (token !== CODIGO_CERTO) return json(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      if (!this.usuarios.has(email)) this.usuarios.set(email, crypto.randomUUID());
      return json(200, this.sessao(email));
    }
    if (caminho === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') {
      const id = String((corpo as Record<string, unknown>).refresh_token).replace(/^r-/, '');
      const email = [...this.usuarios].find(([, u]) => u === id)?.[0];
      if (!email) return json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
      return json(200, this.sessao(email));
    }
    if (caminho === '/auth/v1/logout') return json(204);
    if (caminho === '/auth/v1/user') {
      const uid = this.dono(req);
      const email = [...this.usuarios].find(([, id]) => id === uid)?.[0];
      return uid && email ? json(200, this.usuario(email)) : json(401, { msg: 'invalid' });
    }

    // ---------- Banco ----------
    const uid = this.dono(req);
    if (!uid) return json(401, { message: 'JWT inválido' });

    if (caminho === '/rest/v1/rpc/delete_my_account') {
      for (const t of Object.values(this.tabelas)) for (const [k, l] of t) if (l.user_id === uid) t.delete(k);
      for (const [email, id] of this.usuarios) if (id === uid) this.usuarios.delete(email);
      return json(204);
    }

    const tabela = caminho.replace('/rest/v1/', '');
    const mapa = this.tabelas[tabela];
    if (!mapa) return json(404, { message: 'tabela?' });

    if (req.method() === 'GET') {
      const desde = url.searchParams.get('changed_at')?.replace('gt.', '') ?? '1970-01-01T00:00:00Z';
      const de = Number(url.searchParams.get('offset') ?? 0);
      const quantos = Number(url.searchParams.get('limit') ?? 1000);
      const linhas = [...mapa.values()]
        .filter((l) => l.user_id === uid && Date.parse(l.changed_at) > Date.parse(desde))
        .sort((a, b) => Date.parse(a.changed_at) - Date.parse(b.changed_at))
        .slice(de, de + quantos);
      return json(200, linhas);
    }

    if (req.method() === 'POST') {
      const chave = CHAVES[tabela]!;
      for (const nova of Array.isArray(corpo) ? corpo : [corpo!]) {
        if (nova.user_id !== uid) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
        const id = String(nova[chave]);
        const antiga = mapa.get(id);
        if (antiga && antiga.user_id !== uid) return json(403, { code: '42501', message: 'row-level security' });
        if (antiga && Date.parse(String(nova.updated_at)) < Date.parse(antiga.updated_at)) continue;
        if (tabela === 'habits' && nova.status === 'ativo') {
          const outroAtivo = [...mapa.values()].some((h) => h.user_id === uid && h.status === 'ativo' && h.id !== nova.id);
          if (outroAtivo) return json(409, { code: '23505', message: 'duplicate key value violates unique constraint "habits_um_ativo"' });
        }
        mapa.set(id, { ...antiga, ...nova, user_id: uid, changed_at: this.agora() } as Linha);
      }
      return json(201);
    }
    return json(405, { message: 'método?' });
  }

  private dono(req: Request): string | undefined {
    const token = req.headers()['authorization']?.replace(/^Bearer /, '') ?? '';
    const partes = token.split('.');
    if (partes.length !== 3) return undefined;
    const sub = (JSON.parse(Buffer.from(partes[1]!, 'base64url').toString()) as { sub?: string; role?: string }).sub;
    return sub && [...this.usuarios.values()].includes(sub) ? sub : undefined;
  }

  private usuario(email: string) {
    const id = this.usuarios.get(email)!;
    return { id, aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' };
  }

  private sessao(email: string) {
    const id = this.usuarios.get(email)!;
    const jwt = [b64({ alg: 'HS256', typ: 'JWT' }), b64({ sub: id, role: 'authenticated', aud: 'authenticated', exp: 4102444800, email }), 'assinatura'].join('.');
    return { access_token: jwt, token_type: 'bearer', expires_in: 3600, refresh_token: `r-${id}`, user: this.usuario(email) };
  }
}
