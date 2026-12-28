import { Screen } from '../components/AppShell'
import { Banner, Pill } from '../components/ui'
import { useSession } from '../lib/session'
import { formatShortDate } from '../lib/utils'

/**
 * Pantalla de suscripción — maqueta.
 * El checkout real se conecta en la fase 2 (ver docs/MONETIZACION.md).
 */
export default function Suscripcion() {
  const { house } = useSession()
  if (!house) return null

  return (
    <Screen title="Suscripción" back>
      {house.plan === 'trial' && house.trial_ends_at && (
        <Banner tone="info">
          <span>✨</span>
          <span>
            Estás de prueba hasta el <b>{formatShortDate(house.trial_ends_at)}</b>.
            No has introducido ningún dato de pago.
          </span>
        </Banner>
      )}

      <section className="card">
        <div className="spread" style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: 18 }}>Tribu completo</h2>
          <Pill tone="ok">Recomendado</Pill>
        </div>
        <p style={{ fontSize: 32, fontWeight: 800, margin: '4px 0' }}>
          96 € <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink-3)' }}>/ año</span>
        </p>
        <p className="small muted" style={{ marginTop: 0 }}>
          8 € al mes, se paga una vez al año. IVA incluido. Factura automática.
        </p>
        <ul className="postbody" style={{ paddingLeft: 18, marginBottom: 14 }}>
          <li>Hasta 4 peques y todas sus familias</li>
          <li>Registro diario, caja, blog y papeles</li>
          <li>Sin coste por familia: invita a los dos progenitores, abuelos…</li>
          <li>Tus datos exportables en cualquier momento</li>
        </ul>
        <button className="btn block" onClick={() => alert('Aquí iría el checkout de Stripe.')}>
          Suscribirme
        </button>
        <p className="hint">
          ¿Prefieres Bizum? Escríbenos y te mandamos una solicitud de cobro anual.
        </p>
      </section>

      <section className="card flat">
        <h2 style={{ fontSize: 16, marginBottom: 8 }}>¿Por qué precio plano?</h2>
        <p className="postbody" style={{ margin: 0 }}>
          Una madre de día tiene 4 plazas como máximo. Cobrar por niño, como hacen
          las apps pensadas para escuelas infantiles, te penaliza justo cuando
          llenas. Aquí pagas lo mismo con 1 que con 4.
        </p>
      </section>
    </Screen>
  )
}
