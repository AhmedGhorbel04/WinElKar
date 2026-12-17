import { useEffect, useState } from 'react'
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import * as Network from 'expo-network'
import {
  deadline,
  reconcile,
  db,
  duties,
  permissions,
  begin,
  firstFix,
  end,
  read,
  running,
  sync,
  type Duty,
} from './tracker'

const copy = {
  ar: {
    driver: 'السائق',
    email: 'البريد الإلكتروني',
    password: 'كلمة السر',
    login: 'دخول',
    logout: 'خروج',
    refresh: 'تحديث',
    empty: 'لا يوجد تكليف متاح',
    pick: 'اختر حافلتك',
    start: 'ابدأ الرحلة',
    end: 'أنهِ الرحلة',
    resume: 'استأنف التتبع',
    warning: 'توقّف قبل استعمال الهاتف. تتم مشاركة موقع الحافلة أثناء الرحلة حتى والشاشة مغلقة.',
    permission: 'السماح بالموقع دائماً مطلوب. تحقّق من الإعدادات.',
    failure: 'تعذّرت العملية. تحقّق من الحساب والاتصال ثم أعد المحاولة.',
    online: 'متصل',
    offline: 'دون اتصال',
    background: 'التتبع في الخلفية',
    active: 'نشط',
    stopped: 'متوقّف',
    last: 'آخر إرسال',
    pending: 'في الانتظار',
    duration: 'المدة',
    trip: 'الرحلة',
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    ending: 'بانتظار تأكيد إنهاء الرحلة',
    weak: 'إشارة غير موثوقة',
    waiting: 'بانتظار الموقع',
    bus: 'الحافلة',
  },
  fr: {
    driver: 'Conducteur',
    email: 'E-mail',
    password: 'Mot de passe',
    login: 'Connexion',
    logout: 'Déconnexion',
    refresh: 'Actualiser',
    empty: 'Aucune affectation disponible',
    pick: 'Choisissez votre bus',
    start: 'Démarrer',
    end: 'Terminer',
    resume: 'Reprendre le suivi',
    warning:
      'Arrêtez-vous avant toute action. La position du bus est partagée pendant le trajet, même écran verrouillé.',
    permission: 'Autorisez toujours la localisation dans les réglages.',
    failure: 'Échec. Vérifiez votre compte et votre connexion puis réessayez.',
    online: 'En ligne',
    offline: 'Hors ligne',
    background: 'Suivi en arrière-plan',
    active: 'Actif',
    stopped: 'Arrêté',
    last: 'Dernier envoi',
    pending: 'En attente',
    duration: 'Durée',
    trip: 'Trajet',
    confirm: 'Confirmer',
    cancel: 'Annuler',
    ending: 'Fin du trajet en attente',
    weak: 'Signal incertain',
    waiting: 'En attente du GPS',
    bus: 'Bus',
  },
  en: {
    driver: 'Driver',
    email: 'Email',
    password: 'Password',
    login: 'Sign in',
    logout: 'Sign out',
    refresh: 'Refresh',
    empty: 'No available assignment',
    pick: 'Choose your bus',
    start: 'Start trip',
    end: 'End trip',
    resume: 'Resume tracking',
    warning:
      'Park before using your phone. Bus location is shared during the trip, even with the screen locked.',
    permission: 'Enable location services and allow background access in Settings.',
    failure: 'Action failed. Check your account and connection, then retry.',
    online: 'Online',
    offline: 'Offline',
    background: 'Background tracking',
    active: 'Active',
    stopped: 'Stopped',
    last: 'Last sent',
    pending: 'Pending',
    duration: 'Duration',
    trip: 'Trip',
    confirm: 'Confirm',
    cancel: 'Cancel',
    ending: 'Trip closure pending',
    weak: 'Unreliable signal',
    waiting: 'Waiting for GPS',
    bus: 'Bus',
  },
} as const

export default function App() {
  const [lang, setLang] = useState<keyof typeof copy>('ar')
  const t = copy[lang]
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('')
  const [owner, setOwner] = useState(''),
    [items, setItems] = useState<Duty[]>([])
  const [choice, choose] = useState('')
  const [busy, setBusy] = useState(false),
    [issue, setIssue] = useState<'permission' | 'failure' | null>(null)
  const [state, setState] = useState<Awaited<ReturnType<typeof read>>>(null)
  const [active, setActive] = useState(false),
    [now, setNow] = useState(0)
  const net = Network.useNetworkState()
  const online = net.isConnected && net.isInternetReachable !== false
  const trip = items.find((d) => d.trip)
  const local = state?.owner === owner ? state : null
  const id = local?.trip ?? trip?.trip
  const started = local?.started ?? (trip?.started ? Date.parse(trip.started) : 0)
  const seconds = Math.max(0, Math.floor((now - started) / 1000))
  const duration = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      setOwner(session?.user.id ?? '')
      if (!session) setItems([])
    })
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') db?.auth.startAutoRefresh()
      else db?.auth.stopAutoRefresh()
    })
    return () => {
      data.subscription.unsubscribe()
      sub.remove()
    }
  }, [])
  useEffect(() => {
    if (!owner) return
    let alive = true
    async function update() {
      try {
        const checkedAt = Date.now()
        const rows = await duties()
        if (alive) await reconcile(owner, rows, checkedAt)
        if (alive) {
          setItems(rows)
          setIssue((previous) => (previous === 'failure' ? null : previous))
        }
      } catch {
        if (alive) setIssue('failure')
      }
    }
    async function poll() {
      try {
        const [current, on] = await Promise.all([read(), running()])
        if (alive) {
          setState(current)
          setActive(on)
          setNow(Date.now())
        }
      } catch {
        if (alive) setIssue('failure')
      }
    }
    void update()
    void poll()
    if (online) void sync().catch(() => setIssue('failure'))
    const timer = setInterval(poll, 2000)
    const retry = setInterval(() => {
      void sync().catch(() => setIssue('failure'))
    }, 10000)
    const refresh = setInterval(update, 30000)
    return () => {
      alive = false
      clearInterval(timer)
      clearInterval(retry)
      clearInterval(refresh)
    }
  }, [owner, online])
  async function act(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setIssue(null)
    try {
      await fn()
    } catch {
      setIssue('failure')
    } finally {
      if (owner)
        try {
          setState(await read())
          setActive(await running())
          setItems(await duties())
        } catch {
          setIssue('failure')
        }
      setBusy(false)
    }
  }
  function button(label: string, fn: () => void, danger = false) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={fn}
        style={[s.button, danger && s.danger, busy && s.muted]}
      >
        <Text style={s.white}>{label}</Text>
      </Pressable>
    )
  }
  function confirm(label: string, fn: () => Promise<void>) {
    Alert.alert(label, t.warning, [
      { text: t.cancel, style: 'cancel' },
      { text: t.confirm, onPress: () => void act(fn) },
    ])
  }
  async function start(d: Duty) {
    if (!(await permissions())) {
      setIssue('permission')
      return
    }
    let target = d.trip
    if (!target) {
      const { data, error } = await db!
        .rpc('start_trip', { assignment: d.assignment })
        .abortSignal(deadline())
      if (error || !data) throw Error('start')
      target = data
    }
    await begin(owner, target)
    choose('')
    void firstFix()
  }
  function row(label: string, value: string | number) {
    return (
      <View style={s.row}>
        <Text style={s.label}>{label}</Text>
        <Text style={s.value}>{value}</Text>
      </View>
    )
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[s.page, { direction: lang === 'ar' ? 'rtl' : 'ltr' }]}
    >
      <View style={s.row}>
        <Text style={s.brand}>WinElKar</Text>
        <View style={s.lang}>
          {(['ar', 'fr', 'en'] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={s.choice}>
              <Text style={{ color: lang === l ? '#72efd2' : 'white' }}>
                {l === 'ar' ? 'ع' : l.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text style={s.title}>
        {t.driver} · {online ? t.online : t.offline}
      </Text>
      {!db ? (
        <Text style={s.white}>Configure HTTPS Supabase URL and publishable key.</Text>
      ) : !owner ? (
        <View style={s.card}>
          <TextInput
            style={s.input}
            accessibilityLabel={t.email}
            placeholder={t.email}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={s.input}
            accessibilityLabel={t.password}
            placeholder={t.password}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {button(
            t.login,
            () =>
              void act(async () => {
                const { error } = await db!.auth.signInWithPassword({
                  email: email.trim(),
                  password,
                })
                setPassword('')
                if (error) throw error
              }),
          )}
        </View>
      ) : (
        <>
          <Text style={s.note}>{t.warning}</Text>
          {id && (
            <View style={s.card}>
              <Text style={s.value}>
                {t.trip} · {id.slice(0, 8)}
              </Text>
              {trip && (
                <Text style={s.bus}>
                  {t.bus} {trip.code} · {trip.line} → {trip.destination}
                </Text>
              )}
              {row(t.duration, duration)}
              {row(t.background, active && local && !local.ending ? t.active : t.stopped)}
              {row(
                'GPS',
                local?.issue
                  ? t.weak
                  : local?.last && now - local.last < 45000
                    ? t.active
                    : t.waiting,
              )}
              {row(t.pending, local?.points.length ?? 0)}
              {row(t.last, local?.last ? new Date(local.last).toLocaleTimeString() : '—')}
              {local?.ending ? (
                <Text>{t.ending}</Text>
              ) : (
                !active &&
                trip?.eligible &&
                button(t.resume, () => confirm(t.resume, () => start(trip)))
              )}
              {button(t.end, () => confirm(t.end, () => end(owner, id)), true)}
            </View>
          )}
          {!id && items.length > 0 && <Text style={s.white}>{t.pick}</Text>}
          {!id && items.length === 0 && <Text style={s.white}>{t.empty}</Text>}
          {!id &&
            items.map((d) => (
              <View style={s.card} key={d.assignment}>
                <Text style={s.bus}>
                  {t.bus} {d.code} · {d.line}
                </Text>
                <Text style={s.value}>{d.destination}</Text>
                {choice === d.assignment
                  ? button(t.start, () => confirm(t.start + ' · ' + d.code, () => start(d)))
                  : button(t.pick + ' · ' + d.code, () => choose(d.assignment))}
              </View>
            ))}
          {button(t.refresh, () => void act(sync))}
          {!id &&
            button(
              t.logout,
              () =>
                void act(async () => {
                  if ((await read()) || (await running())) throw Error('tracking')
                  const { error } = await db!.auth.signOut({ scope: 'local' })
                  if (error) throw error
                }),
            )}
        </>
      )}
      {issue && (
        <Text accessibilityRole="alert" style={s.error}>
          {t[issue]}
        </Text>
      )}
    </ScrollView>
  )
}
const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 68,
    paddingBottom: 48,
    gap: 18,
    backgroundColor: '#082e30',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  lang: { flexDirection: 'row' },
  choice: { padding: 13 },
  brand: { fontSize: 24, color: '#72efd2', fontWeight: '800' },
  title: { fontSize: 26, color: 'white', fontWeight: '700' },
  note: { color: '#d3ece9', lineHeight: 24, fontSize: 16 },
  card: { backgroundColor: '#f6fbf9', borderRadius: 22, padding: 20, gap: 18 },
  input: {
    borderColor: '#95b3ab',
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    color: '#103532',
  },
  bus: { fontSize: 23, fontWeight: '800', color: '#114741' },
  label: { color: '#41605d', fontSize: 16 },
  value: { color: '#102f31', fontSize: 17, fontWeight: '600' },
  button: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#007354',
  },
  white: { fontSize: 18, fontWeight: '700', color: 'white' },
  danger: { backgroundColor: '#b52e39' },
  muted: { opacity: 0.6 },
  error: { color: '#ffcdab', fontSize: 17 },
})
