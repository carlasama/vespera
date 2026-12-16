import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../dados/db';
import { nuvemDisponivel } from '../dados/nuvem';

/** Entrada discreta para a conta: "guardar na nuvem" sem conta, "conta" com conta. */
export function LinkConta({ texto }: { texto?: string }) {
  const temConta = useLiveQuery(async () => !!(await db.meta.get('conta')), []);
  if (!nuvemDisponivel || temConta === undefined) return null;
  return (
    <a className="link-conta" href="#conta">
      {texto ?? (temConta ? 'Conta' : 'Guardar na nuvem')}
    </a>
  );
}
