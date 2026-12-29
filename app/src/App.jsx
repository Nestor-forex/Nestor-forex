import { useEffect, useMemo, useState } from 'react'
import Splash from './components/Splash'
import CargandoApp from './components/CargandoApp'
import Auth from './components/Auth'
import Pendiente from './components/Pendiente'
import SinPlan from './components/SinPlan'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import BarridoTab from './components/BarridoTab'
import AvisosCard from './components/AvisosCard'
import AvisosExperimentos from './components/AvisosExperimentos'
import MisAvisos from './components/MisAvisos'
import FiltroPares from './components/FiltroPares'
import CotizacionesVivo from './components/CotizacionesVivo'
import Tasas from './components/Tasas'
import Cot from './components/Cot'
import Oro from './components/Oro'
import Estacionalidad from './components/Estacionalidad'
import Calendario from './components/Calendario'
import Noticias from './components/Noticias'
import HistorialTab from './components/HistorialTab'
import ExperimentosTab from './components/ExperimentosTab'
import EnlaceExperimentos from './components/EnlaceExperimentos'
import EnlaceComunidad from './components/EnlaceComunidad'
import Comunidad from './components/Comunidad'
import EnlaceSoporte from './components/EnlaceSoporte'
import Soporte from './components/Soporte'
import TableroCompleto from './components/TableroCompleto'
import Curso from './components/Curso'
import Recorrido from './components/Recorrido'
import { recorridoVisto } from './lib/recorrido'
import AceptarAviso from './components/AceptarAviso'
import { avisoAceptado } from './lib/aceptacion'
import { useConstancia } from './lib/useConstancia'
import { useUltimaVisita } from './lib/useUltimaVisita'
import { useEstilo } from './lib/useEstilo'
import MiEstilo from './components/MiEstilo'
import SetupDetalle from './components/SetupDetalle'
import AnalizadorTab from './components/AnalizadorTab'
import PasoAPaso, { EntradaPasoAPaso } from './components/PasoAPaso'
import { useT } from './lib/i18n'
import DiarioTab from './components/DiarioTab'
import CalculadoraTab from './components/CalculadoraTab'
import MiembrosTab from './components/MiembrosTab'
import { firebaseListo } from './lib/firebase'
import { useAuthUser } from './lib/useAuthUser'
import { useMembers } from './lib/useMembers'
import { useTrades } from './lib/useTrades'
import { usePractica } from './lib/usePractica'
import { useMarketData } from './lib/useMarketData'
import { usePrecioMt5 } from './lib/usePrecioMt5'
import { fuenteDePrecios } from './lib/precioVivo'
import { useCalendario } from './lib/useCalendario'
import { useCot } from './lib/useCot'
import { useOro } from './lib/useOro'
import { decidirModo, filtrarMercado, guardarModo, leerModo, resumenVista } from './lib/vistaPares'
import { useAvisos } from './lib/useAvisos'
import { leerPerfil } from './lib/perfilRiesgo'
import { PAIR_NAMES } from './lib/pairs'

// La clave con la que se recuerda qué setup está abierto en la pantalla de
// detalle. Lleva el `tipo` a propósito: ver el comentario de `detalle`.
const claveSetup = (s) => `${s.name}|${s.lado}|${s.tipo ?? ''}`

const NOMBRE_APP = 'NESTOR FOREX SWING'

function SinConfigurar() {
  return (
    <div style={{ flex: 1, padding: '48px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="eyebrow" style={{ fontSize: 11 }}>
        TRADING · FX
      </div>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{NOMBRE_APP}</h1>
      <div className="card" style={{ borderColor: 'oklch(0.4 0.06 85)' }}>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Esta copia de la app todavía no tiene configuradas las claves de Firebase, así que el ingreso y el registro no van a
          funcionar. Configura las variables <code>VITE_FIREBASE_*</code> y vuelve a publicar.
        </p>
      </div>
    </div>
  )
}

// Una notificación puede abrir la app en una pestaña concreta (`./?tab=avisos`,
// `./?tab=soporte`). Hasta el 2026-12-15 nadie leía ese `?tab=` y el aviso
// abría siempre el Barrido. Solo estas pestañas: cualquier otra cosa en la
// dirección se ignora.
const TABS_DESDE_URL = ['avisos', 'soporte', 'admin', 'comunidad']
function tabInicial() {
  try {
    const v = new URLSearchParams(window.location.search).get('tab')
    return TABS_DESDE_URL.includes(v) ? v : 'barrido'
  } catch {
    return 'barrido'
  }
}

export default function App() {
  const t = useT()
  // `perfil` es la ficha de Firestore en vivo, y de ahí salen los avisos y la
  // lista de pares de cada persona: `useAvisos` la lee de aquí en vez de abrir
  // una segunda escucha del MISMO documento.
  const {
    authUser, cargandoAuth, perfil, perfilEstado, esAdmin,
    registrar, ingresar, ingresarConGoogle, reenviarConfirmacion, comprobarConfirmacion, salir,
  } = useAuthUser()
  const mercado = useMarketData()
  // De dónde sale el precio que se ve: MT5 si el puente está encendido y su
  // foto es reciente, Twelve Data si no. Ver `lib/precioVivo.js`.
  // Al segundo cuando el puente nuevo está encendido (`usePrecioMt5`). La
  // cabecera solo se redibuja cada 15 s: redibujar la app entera cada segundo
  // por una línea de texto no tiene sentido. La escucha es una sola igual.
  const mt5 = usePrecioMt5({ cadaMs: 15_000 })
  const fp = fuenteDePrecios(mt5)
  // El calendario va en su propio archivo y con su propio horario: el barrido
  // lo publica el vigía una vez al día de lunes a viernes, y el calendario
  // cada cuatro horas TODOS los días, porque el feed cubre la semana en curso
  // y cambia de semana el domingo.
  const calendario = useCalendario()
  // Para el Analizador (2026-11-15). Solo esta app publica COT y oro, así que
  // se bajan aquí y se le pasan: `AnalizadorTab` es GEMELO y no puede importar
  // un hook que la app de intradía no tiene. Son archivos pequeños y con caché.
  const cotAnalizador = useCot()
  const oroAnalizador = useOro()
  const miembros = useMembers(esAdmin)
  const diario = useTrades(authUser?.uid)
  // El modo práctica (2026-11-16): operaciones sin dinero que la app sigue sola.
  const practica = usePractica(authUser?.uid)

  const [screen, setScreen] = useState('splash')
  const [tab, setTab] = useState(tabInicial)
  // El recorrido de bienvenida (2026-12-02): sale solo la primera vez en cada
  // aparato, y desde el curso se puede volver a abrir. Ver `lib/recorrido.js`.
  const [verRecorrido, setVerRecorrido] = useState(() => !recorridoVisto())
  // El aviso que se acepta al entrar (2026-12-16): va ANTES que el recorrido y
  // no se puede saltar. `avisoLocal` solo se enciende si guardar falló por
  // falta de permiso (reglas sin publicar): deja entrar esta vez y se vuelve a
  // pedir la próxima. Ver `lib/aceptacion.js`.
  const [avisoLocal, setAvisoLocal] = useState(false)
  // Lo que el «Paso a paso» le pasa al Analizador (par y dirección ya elegidos).
  // `n` cambia en cada salto para que el Analizador arranque de nuevo con ellos.
  const [inicioAnalizador, setInicioAnalizador] = useState(null)
  const [msgAuth, setMsgAuth] = useState('')
  // Setup abierto en la pantalla de detalle, guardado por nombre + lado + regla
  // en vez de por objeto: así, si el barrido se recarga, el detalle se
  // actualiza solo en lugar de quedarse con los números del momento en que se
  // abrió. El `tipo` va dentro porque dos reglas distintas pueden proponer el
  // mismo par y el mismo lado con niveles distintos — ver `detalle` más abajo.
  const [detalleId, setDetalleId] = useState(null)
  // «Analista constante»: apunta el día al abrir el tablero completo (una vez al día).
  useConstancia(authUser?.uid, perfil, perfilEstado === 'aprobado' && tab === 'tablero')
  // La última visita, para saber qué cuentas llevan 24 meses sin uso (2026-12-29).
  useUltimaVisita(authUser?.uid, perfil)
  // Datos con los que llega precargado el formulario del Diario cuando se
  // anota un setup desde su detalle.
  const [prellenarDiario, setPrellenarDiario] = useState(null)

  // VER TODOS LOS PARES O SOLO LOS MÍOS.
  //
  // La preferencia vive en el TELÉFONO y no en Firestore, a propósito: es una
  // conveniencia de quien mira, como el idioma. Guardarla en la ficha
  // obligaría a ampliar otra vez las reglas de seguridad para algo que no es
  // un dato, y haría que cambiar la vista en el celular cambiara la del
  // computador. La LISTA de pares sí es de la persona y sí va en Firestore.
  //
  // ⚠️ El filtro es solo de PINTADO: `mercado` sigue entero y es lo que se
  // usa para abrir el detalle de una señal y para la calculadora. Si filtrara
  // el cálculo, el ranking de fuerza cambiaría de valor y dejaría de medir lo
  // que dice medir.
  const [modoVista, setModoVista] = useState(leerModo)
  const seguimiento = perfil?.seguimiento
  const modo = decidirModo(modoVista.valor, seguimiento, { pudoLeer: modoVista.pudoLeer })
  const vista = useMemo(() => filtrarMercado(mercado, seguimiento, modo), [mercado, seguimiento, modo])
  const resumenPares = useMemo(() => resumenVista(mercado, seguimiento, modo), [mercado, seguimiento, modo])
  const cambiarVista = (m) => {
    guardarModo(m)
    setModoVista({ valor: m, pudoLeer: true })
  }
  // El arranque guiado guarda la lista con el MISMO `seguir` que la pestaña de
  // avisos: dos formas de escribir `seguimiento` se separarían sin avisar.
  const avisosUsuario = useAvisos(authUser?.uid, perfil)
  // «¿Cómo operas?»: la tarjeta sale en el Barrido mientras no haya respondido.
  const miEstilo = useEstilo(authUser?.uid, perfil)
  const filtroPares = (
    <FiltroPares
      resumen={resumenPares}
      modo={modo}
      onModo={cambiarVista}
      onIrAvisos={() => setTab('avisos')}
      pares={PAIR_NAMES}
      onSeguir={(lista) => avisosUsuario.seguir(lista)}
      seguimiento={seguimiento}
    />
  )

  useEffect(() => {
    if (authUser) setScreen('app')
  }, [authUser])

  useEffect(() => {
    if (perfilEstado === 'retirado') {
      setMsgAuth(t('pendiente.retirado'))
      salir()
      setScreen('auth')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- salir() no cambia de identidad de forma relevante aquí
  }, [perfilEstado])

  if (!firebaseListo) {
    return (
      <div className="app-frame">
        <div className="app-screen">
          <SinConfigurar />
        </div>
      </div>
    )
  }

  if (cargandoAuth) {
    return (
      <div className="app-frame">
        <div className="app-screen">
          <CargandoApp nombreApp={NOMBRE_APP} />
        </div>
      </div>
    )
  }

  const registrarYSeguir = async (nombre, email, clave) => {
    const r = await registrar(nombre, email, clave)
    if (r.ok) setMsgAuth('')
    return r
  }

  // Busca en las TRES listas: si mirara solo `mercado.setups`, el botón «ver la
  // señal en detalle» de una reversión o de un toque de banda abriría una
  // pantalla en blanco.
  //
  // ⚠️⚠️ Y LA CLAVE LLEVA EL `tipo`, QUE NO ES COSMÉTICO. La app mira la fuerza
  // y la reversión mira la fuerza al revés, así que esas dos NUNCA pueden
  // coincidir en par+lado. **Bollinger no mira la fuerza en absoluto**, así que
  // sí puede proponer el mismo par y el mismo lado que la app — y entonces
  // `find` devolvería el primero y abriría los niveles de OTRA regla, que usa
  // otra geometría (vara simétrica contra la de la app). Mismos nombres,
  // niveles distintos: el fallo de siempre. Con el `tipo` dentro no hay dos
  // claves iguales.
  const detalle = detalleId
    ? [...mercado.setups, ...mercado.setupsReversion, ...mercado.setupsBollinger, ...(mercado.setupsRazonables ?? []), ...(mercado.setupsPausados ?? [])].find(
        (s) => claveSetup(s) === detalleId,
      )
    : null

  // Pasa el setup al Diario: llena el par, la dirección y una nota con los
  // niveles, y lo deja como operación abierta. El lote y el resultado los pone
  // Néstor, que son lo único que la app no puede saber.
  const anotarEnDiario = (s) => {
    const c = s.crudo
    const niveles = c ? ` · entrada ${c.precio.toFixed(c.dec)} · SL ${c.sl.toFixed(c.dec)} · TP ${c.tp.toFixed(c.dec)} · R/B 1:${c.rr.toFixed(1)}` : ''
    setPrellenarDiario({
      par: s.name,
      dir: s.lado === 'COMPRA' ? 'Compra' : 'Venta',
      nota: t('detalle.notaDiario', { niveles }),
      abierta: true,
    })
    setDetalleId(null)
    setTab('diario')
  }

  const ingresarYSeguir = async (email, clave) => {
    const r = await ingresar(email, clave)
    if (r.ok) setMsgAuth('')
    return r
  }

  const googleYSeguir = async () => {
    const r = await ingresarConGoogle()
    if (r.ok) setMsgAuth('')
    return r
  }

  const salirYVolver = () => {
    salir()
    setScreen('splash')
    setTab('barrido')
  }

  return (
    <div className="app-frame">
      <div className="app-screen">
        {screen === 'splash' && !authUser && (
          <Splash
            nombreApp={NOMBRE_APP}
            onEntrar={() => {
              setScreen('auth')
              setMsgAuth('')
            }}
          />
        )}

        {screen === 'auth' && !authUser && (
          <Auth nombreApp={NOMBRE_APP} msg={msgAuth} onRegistrar={registrarYSeguir} onIngresar={ingresarYSeguir} onGoogle={googleYSeguir} />
        )}

        {authUser && perfilEstado === 'cargando' && <CargandoApp nombreApp={NOMBRE_APP} />}

        {authUser && perfilEstado === 'pendiente' && (
          <Pendiente
            nombreApp={NOMBRE_APP}
            onSalir={salirYVolver}
            uid={authUser.uid}
            email={authUser.email}
            correoConfirmado={authUser.emailVerified || perfil?.correoConfirmado === true}
            onReenviar={reenviarConfirmacion}
            onComprobar={comprobarConfirmacion}
          />
        )}

        {/* Aprobado, pero su plan es de la OTRA app (2026-12-15). */}
        {authUser && perfilEstado === 'sinPlan' && (
          <SinPlan nombreApp={NOMBRE_APP} ficha={perfil} onSalir={salirYVolver} uid={authUser.uid} email={authUser.email} />
        )}

        {authUser && perfilEstado === 'aprobado' && !detalle && tab !== 'tablero' && (
          <>
            <Header nombreApp={NOMBRE_APP} saludo={esAdmin ? t('comun.administrador') : authUser.email || ''} onSalir={salirYVolver} onAprender={() => { setTab('curso'); window.scrollTo?.(0, 0) }} />
            <main className="nf-main" style={{ flex: 1, padding: '18px 18px 96px' }}>
              {tab === 'barrido' && (
                <>
                  <EntradaPasoAPaso onEmpezar={() => { setTab('pasos'); window.scrollTo?.(0, 0) }} />
                  {filtroPares}
                  {miEstilo.sabido && <MiEstilo estilo={miEstilo.estilo} guardar={miEstilo.guardar} />}
                  <BarridoTab
                    loading={vista.loading}
                    error={vista.error}
                    stale={vista.stale}
                    guardadoEl={vista.guardadoEl}
                    generadoEl={vista.generadoEl}
                    horasViejo={vista.horasViejo}
                    costePorAntiguedad={vista.costePorAntiguedad}
                    monedas={vista.monedas}
                    pares={vista.pares}
                    corte={vista.corte}
                    fp={fp}
                    mt5Hora={mt5.actualizadoEl}
                    onVerTablero={() => setTab('tablero')}
                  />
                  {/* Va aquí y no en una pestaña propia porque es donde
                      aparecen las señales: el aviso es para no tener que
                      volver a esta pantalla a mirar. */}
                  <AvisosCard uid={authUser.uid} />
                  {/* Los avisos de los experimentos se mudaron a Historial →
                      Experimentos (2026-12-07), con todo lo demás que está en
                      pruebas. Aquí queda el camino para llegar. */}
                  <EnlaceExperimentos onIr={() => { setTab('experimentos'); window.scrollTo?.(0, 0) }} />
                  <EnlaceComunidad uid={authUser.uid} esAdmin={esAdmin} onIr={() => { setTab('comunidad'); window.scrollTo?.(0, 0) }} />
                  {/* El soporte (2026-12-15): una conversación privada con Néstor. */}
                  <EnlaceSoporte esAdmin={esAdmin} onIr={() => { setTab('soporte'); window.scrollTo?.(0, 0) }} />
                  {/* ⚠️ EL CALENDARIO SE MUDÓ AQUÍ DESDE EL TABLERO COMPLETO
                      (2026-09-15), y el motivo lo dio Néstor con tres palabras:
                      **«¿dónde está el calendario?»**.

                      Estaba en el tablero completo, o sea detrás de «Ver tablero
                      completo →», mientras las otras tres herramientas de
                      información —spread, tasas y COT— vivían en esta pestaña.
                      El dueño de la app no lo encontraba; nadie más iba a
                      encontrarlo.

                      Y es justo el que peor aguanta estar escondido: es el
                      ÚNICO que caduca en horas. Comprobado ese día contra el
                      archivo real de producción — había 13 eventos en las
                      próximas 48 h, con la Fed entre ellos. Un aviso de la Fed
                      que hay que ir a buscar dos pantallas más adentro no es un
                      aviso.

                      Va ARRIBA de las otras tres a propósito: aquéllas dicen lo
                      que cuesta la operación —no cambian de aquí a mañana— y
                      ésta dice a qué hora conviene no estar dentro. */}
                  <Calendario cal={calendario} />
                  {/* Justo debajo del calendario: aquél dice qué se va a
                      publicar; éste, qué publicaron ya los bancos centrales.
                      Titulares tal cual, con su fuente, y nunca una dirección. */}
                  <Noticias />
                  {/* Debajo de los avisos y no arriba del barrido: el barrido
                      es lo que se viene a mirar, y esto es una herramienta de
                      apoyo para el momento de entrar. */}
                  <CotizacionesVivo />
                  {/* Justo DEBAJO de las cotizaciones, y no en el tablero:
                      son las dos mitades del peaje. Aquella enseña el spread,
                      que se paga UNA VEZ al entrar; ésta, de dónde sale lo que
                      se paga (o se cobra) CADA NOCHE que siga abierta.
                      Separarlas obligaría a buscar en dos pantallas lo que es
                      la misma pregunta: cuánto cuesta esta operación. */}
                  <Tasas />
                  {/* El COT va aquí y no en el tablero porque es, como el
                      barrido, una foto POR DIVISA: arriba se ve cuál está
                      fuerte esta semana y aquí al lado cuánto tienen comprado
                      o vendido los grandes en cada una. Son la misma pregunta
                      mirada desde dos sitios.
                      ⚠️ Solo en Swing: el COT es semanal y llega con entre 3 y
                      10 días de retraso. Ver la cabecera de `useCot.js`. */}
                  <Cot />
                  {/* El oro va el ÚLTIMO de las herramientas de información, y
                      es deliberado: es la que menos habla de los pares. Las
                      cuatro de arriba dicen algo DE la operación —a qué hora no
                      entrar, qué cuesta abrirla, qué cuesta mantenerla, cómo
                      está posicionada esa divisa— y ésta es contexto de otro
                      mercado que solo toca a los pares a través de un número
                      medido.
                      ⚠️ Solo en Swing, por el mismo motivo que la correlación
                      entre pares: la ventana de 60 sesiones son 60 DÍAS aquí y
                      60 HORAS en la app hermana. Ver `useOro.js`. */}
                  <Oro />
                  {/* LA ÚLTIMA, y el orden tiene un porqué: las cinco de
                      arriba dicen algo del AHORA —a qué hora no entrar, qué
                      cuesta abrir, qué cuesta mantener, cómo está posicionada
                      la divisa, qué hace el oro hoy— y ésta dice qué suele
                      pasar en este día de la semana y en este mes. Es la única
                      que no cambia de un día para otro, así que va al final.

                      ⚠️ Mide CUÁNTO se mueve, nunca hacia dónde, y no apaga ni
                      reordena ninguna señal. Si algún día decidiera, sería un
                      FILTRO y tendría que pasar por el banco de pruebas con su
                      listón escrito antes — van nueve familias medidas y nueve
                      fallando. */}
                  <Estacionalidad />
                </>
              )}
              {tab === 'diario' && (
                <DiarioTab
                  trades={diario.trades}
                  cargando={diario.cargando}
                  onGuardar={diario.guardar}
                  onBorrar={diario.borrar}
                  onCerrar={diario.cerrar}
                  prellenar={prellenarDiario}
                  onPrellenado={() => setPrellenarDiario(null)}
                  onVerSenales={() => setTab('barrido')}
                  perfilRiesgo={perfil?.perfilRiesgo}
                  ficha={perfil}
                  onIrAlPerfil={() => setTab('calc')}
                  practica={practica.ops}
                  onBorrarPractica={practica.borrar}
                  onIrAnalizar={() => setTab('analizar')} velasPractica={mercado.velasPractica}
                />
              )}
              {tab === 'analizar' && (
                <AnalizadorTab
                  key={inicioAnalizador?.n ?? 0}
                  parInicial={inicioAnalizador?.par ?? null}
                  ladoInicial={inicioAnalizador?.lado ?? null}
                  fichas={mercado.fichas}
                  ratesUSD={mercado.ratesUSD}
                  uid={authUser.uid}
                  ficha={perfil}
                  trades={diario.trades}
                  cal={calendario}
                  cot={cotAnalizador}
                  oro={oroAnalizador}
                  correlaciones={mercado.correlaciones}
                  onAnotar={(pre) => {
                    setPrellenarDiario(pre)
                    setTab('diario')
                  }}
                  onIrAlPerfil={() => setTab('calc')}
                  vela={mercado.ultima}
                  onPracticar={practica.crear}
                  onVerPractica={() => setTab('diario')}
                />
              )}
              {tab === 'pasos' && (
                <PasoAPaso
                  monedas={mercado.monedas}
                  pares={mercado.pares}
                  fichas={mercado.fichas}
                  cal={calendario}
                  trades={diario.trades}
                  perfil={leerPerfil(perfil?.perfilRiesgo)}
                  correlaciones={mercado.correlaciones}
                  quotes={mt5.quotes}
                  onIr={(destino) => { setTab(destino); window.scrollTo?.(0, 0) }}
                  onAnalizar={(par, lado) => {
                    setInicioAnalizador((x) => ({ par, lado, n: (x?.n ?? 0) + 1 }))
                    setTab('analizar')
                    window.scrollTo?.(0, 0)
                  }}
                />
              )}
              {tab === 'curso' && (
                <Curso
                  uid={authUser.uid}
                  ficha={perfil}
                  onIr={(destino) => { setTab(destino); window.scrollTo?.(0, 0) }}
                  onRecorrido={() => setVerRecorrido(true)}
                  // Los ejercicios con los datos de hoy (2026-12-16): el par y
                  // sus números, y el camino al Analizador con ese par elegido.
                  mercado={{ fichas: mercado.fichas, tasas: mercado.ratesUSD, mt5 }}
                  onAnalizar={(par) => {
                    setInicioAnalizador((x) => ({ par, lado: null, n: (x?.n ?? 0) + 1 }))
                    setTab('analizar')
                    window.scrollTo?.(0, 0)
                  }}
                />
              )}
              {tab === 'historial' && <HistorialTab onTab={setTab} />}
              {/* TODO lo que está en pruebas, junto (2026-12-07). Ver
                  `ExperimentosTab.jsx`. La barra de abajo marca «Historial». */}
              {tab === 'experimentos' && (
                <ExperimentosTab
                  onTab={setTab}
                  onVerSetup={(s) => setDetalleId(claveSetup(s))}
                  cargandoMercado={vista.loading || !!vista.error}
                  setupsApp={vista.setups}
                  setupsReversion={vista.setupsReversion}
                  setupsBollinger={vista.setupsBollinger}
                  setupsRazonables={vista.setupsRazonables}
                  setupsPausados={vista.setupsPausados}
                  // Cada miembro elige qué experimentos le suenan (2026-11-15). Lo
                  // que no toque, no le suena.
                  avisos={<AvisosExperimentos uid={authUser.uid} ficha={perfil} esAdmin={esAdmin} />}
                />
              )}
              {tab === 'avisos' && <MisAvisos uid={authUser.uid} perfil={perfil} />}
              {tab === 'comunidad' && <Comunidad uid={authUser.uid} esAdmin={esAdmin} nombre={perfil?.nombre} perfil={perfil} />}
              {tab === 'soporte' && <Soporte uid={authUser.uid} email={authUser.email} esAdmin={esAdmin} usuarios={miembros.usuarios} />}
              {tab === 'calc' && <CalculadoraTab ratesUSD={mercado.ratesUSD} loadingTasas={mercado.loading} errorTasas={mercado.error} uid={authUser.uid} ficha={perfil} />}
              {tab === 'admin' && esAdmin && (
                <MiembrosTab usuarios={miembros.usuarios} cargando={miembros.cargando} onAprobar={miembros.aprobar} onRetirar={miembros.retirar} onFijarVence={miembros.fijarVence} onFijarPlan={miembros.fijarPlan} onDarPrueba={miembros.darPrueba} onFundador={miembros.fijarFundador} onAvisoBorrado={miembros.marcarAvisoBorrado} onIrSoporte={() => { setTab('soporte'); window.scrollTo?.(0, 0) }} />
              )}
            </main>
            <BottomNav tab={tab} onTab={setTab} esAdmin={esAdmin} />
          </>
        )}

        {/* Encima de todo y solo para quien ya está aprobado: a quien espera
            aprobación no le sirve un recorrido por pestañas que no puede abrir. */}
        {authUser && perfilEstado === 'aprobado' && !avisoAceptado(perfil) && !avisoLocal && (
          <AceptarAviso uid={authUser.uid} onSalir={salirYVolver} onAceptadoLocal={() => setAvisoLocal(true)} />
        )}

        {authUser && perfilEstado === 'aprobado' && (avisoAceptado(perfil) || avisoLocal) && verRecorrido && (
          <Recorrido
            onCerrar={() => setVerRecorrido(false)}
            onIr={(destino) => {
              setDetalleId(null)
              setTab(destino)
              window.scrollTo?.(0, 0)
            }}
          />
        )}

        {authUser && perfilEstado === 'aprobado' && detalle && (
          <SetupDetalle setup={detalle} corte={mercado.corte} onVolver={() => setDetalleId(null)} onAnotar={anotarEnDiario} />
        )}

        {authUser && perfilEstado === 'aprobado' && !detalle && tab === 'tablero' && (
          <TableroCompleto
            onVolver={() => setTab('barrido')}
            onVerSetup={(s) => setDetalleId(claveSetup(s))}
            filtro={filtroPares}
            loading={vista.loading}
            error={vista.error}
            stale={vista.stale}
            guardadoEl={vista.guardadoEl}
            generadoEl={vista.generadoEl}
            horasViejo={vista.horasViejo}
            costePorAntiguedad={vista.costePorAntiguedad}
            monedas={vista.monedas}
            pares={vista.pares}
            compras={vista.compras}
            ventas={vista.ventas}
            vigilancia={vista.vigilancia}
            setups={vista.setups}
            setupsPausados={vista.setupsPausados}
            onIrExperimentos={() => { setTab('experimentos'); window.scrollTo?.(0, 0) }}
            correlaciones={vista.correlaciones}
            compresionPares={vista.compresionPares}
            riesgoSenales={vista.riesgoSenales}
            corte={vista.corte}
                    fp={fp}
                    mt5Hora={mt5.actualizadoEl}
          />
        )}
      </div>
    </div>
  )
}
