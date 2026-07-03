import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutGrid,
  LoaderCircle,
  Search,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react'
import {
  type Appointment,
  createNotification,
  type CreateNotificationPayload,
  type Dentist,
  getNotifications,
  type Notification,
  type Patient,
  type Prediction,
  type Procedure,
  getApiBaseUrl,
  getAppointments,
  getDentists,
  getPatients,
  getProcedures,
} from './lib/api'
import brandLogo from './assets/logo.png'

type SectionId =
  | 'resumen'
  | 'agenda'
  | 'pacientes'
  | 'atenciones'
  | 'notificaciones'

type SimulationScenarioId =
  | 'procedimiento_extendido'
  | 'paciente_tarde'
  | 'dentista_recupera_tiempo'
  | 'atencion_fluida'

type DentistEventId =
  | 'anestesia_adicional'
  | 'radiografia_extra'
  | 'ajuste_complejo'
  | 'paciente_tarde_box'
  | 'pausa_esterilizacion'
  | 'box_liberado'

type NotificationTemplateType = CreateNotificationPayload['type']

const navigation: Array<{
  id: SectionId
  label: string
  icon: typeof LayoutGrid
}> = [
  { id: 'resumen', label: 'Resumen', icon: LayoutGrid },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'pacientes', label: 'Pacientes', icon: Users },
  { id: 'atenciones', label: 'Atenciones', icon: Stethoscope },
  { id: 'notificaciones', label: 'Notificaciones', icon: Bell },
]

const simulationScenarios: Array<{
  id: SimulationScenarioId
  label: string
  description: string
  baseMinutes: number
  direction: 1 | -1
  trigger: string
}> = [
  {
    id: 'procedimiento_extendido',
    label: 'Procedimiento se extiende',
    description: 'La atencion requiere mas tiempo por complejidad clinica.',
    baseMinutes: 9,
    direction: 1,
    trigger: 'duracion_real_supera_historico',
  },
  {
    id: 'paciente_tarde',
    label: 'Paciente llega tarde',
    description: 'La recepcion marca llegada tardia y la cola se desplaza.',
    baseMinutes: 7,
    direction: 1,
    trigger: 'checkin_fuera_de_ventana',
  },
  {
    id: 'dentista_recupera_tiempo',
    label: 'Dentista recupera tiempo',
    description: 'La atencion va mas rapido que lo esperado y libera agenda.',
    baseMinutes: 6,
    direction: -1,
    trigger: 'duracion_real_bajo_historico',
  },
  {
    id: 'atencion_fluida',
    label: 'Flujo estable',
    description: 'No se detecta desviacion relevante en la atencion actual.',
    baseMinutes: 2,
    direction: 1,
    trigger: 'variacion_menor',
  },
]

const dentistEventsCatalog: Array<{
  id: DentistEventId
  label: string
  description: string
  impactMinutes: number
}> = [
  {
    id: 'anestesia_adicional',
    label: 'Anestesia adicional',
    description: 'El procedimiento requiere anestesia extra y tiempo de espera.',
    impactMinutes: 8,
  },
  {
    id: 'radiografia_extra',
    label: 'Radiografia adicional',
    description: 'Se solicita imagen complementaria para confirmar la decision clinica.',
    impactMinutes: 6,
  },
  {
    id: 'ajuste_complejo',
    label: 'Ajuste clinico complejo',
    description: 'La atencion exige un ajuste tecnico no planificado.',
    impactMinutes: 10,
  },
  {
    id: 'paciente_tarde_box',
    label: 'Paciente ingreso tarde al box',
    description: 'El paciente se presenta con retraso y desplaza el flujo.',
    impactMinutes: 7,
  },
  {
    id: 'pausa_esterilizacion',
    label: 'Pausa por esterilizacion',
    description: 'El box necesita una pausa breve para recambio y preparacion.',
    impactMinutes: 5,
  },
  {
    id: 'box_liberado',
    label: 'Bloque anterior termino antes',
    description: 'La agenda gana tiempo porque el bloque previo se libero antes.',
    impactMinutes: -6,
  },
]

function formatTime(value: string | null) {
  if (!value) return '--:--'

  return new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(new Date(value))
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10)
}

function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`))
}

function formatDateShort(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`))
}

function formatWeekdayShort(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    weekday: 'short',
    timeZone: 'UTC',
  })
    .format(new Date(`${value}T00:00:00.000Z`))
    .replace('.', '')
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return formatDateInput(date)
}

function isBusinessDay(value: string) {
  const day = new Date(`${value}T00:00:00.000Z`).getUTCDay()
  return day >= 1 && day <= 5
}

function normalizeToBusinessDay(value: string) {
  let current = value

  while (!isBusinessDay(current)) {
    current = addDays(current, 1)
  }

  return current
}

function addBusinessDays(value: string, days: number) {
  let current = normalizeToBusinessDay(value)
  let remaining = Math.abs(days)
  const step = days >= 0 ? 1 : -1

  while (remaining > 0) {
    current = addDays(current, step)

    if (isBusinessDay(current)) {
      remaining -= 1
    }
  }

  return current
}

function getAppointmentEta(appointment: Appointment) {
  return appointment.estimatedStartAt ?? appointment.scheduledStartAt
}

function getLatestPrediction(appointment: Appointment): Prediction | null {
  return appointment.predictions[0] ?? null
}

function getPatientSituation(appointment: Appointment) {
  switch (appointment.status) {
    case 'en_espera':
      return 'Espera con atraso'
    case 'en_atencion':
      return 'Atencion en curso'
    case 'reprogramada':
      return 'Reprogramacion recomendada'
    case 'cancelada':
      return 'Bloque cancelado'
    case 'confirmada':
      return 'Confirmada y monitoreada'
    default:
      return 'Seguimiento preventivo'
  }
}

function getSituationClass(appointment: Appointment) {
  switch (appointment.status) {
    case 'en_espera':
      return 'bg-amber-50 text-amber-700 ring-amber-600/20'
    case 'en_atencion':
      return 'bg-sky-50 text-sky-700 ring-sky-600/20'
    case 'reprogramada':
      return 'bg-violet-50 text-violet-700 ring-violet-600/20'
    case 'cancelada':
      return 'bg-rose-50 text-rose-700 ring-rose-600/20'
    case 'confirmada':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-500/20'
  }
}

function getSuggestedNotification(appointment: Appointment) {
  const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
  const scheduled = formatTime(appointment.scheduledStartAt)
  const eta = formatTime(getAppointmentEta(appointment))

  switch (appointment.status) {
    case 'en_espera':
      return `Enviar aviso de atraso a ${patientName}: nueva hora estimada ${eta}.`
    case 'en_atencion':
      return `Mantener seguimiento activo para ${patientName} mientras la atencion evoluciona.`
    case 'reprogramada':
      return `Confirmar nueva ventana horaria con ${patientName} y ofrecer alternativas.`
    case 'cancelada':
      return `Proponer reagendamiento a ${patientName} tras la cancelacion del bloque ${scheduled}.`
    case 'confirmada':
      return `Enviar confirmacion final a ${patientName} para su atencion de las ${scheduled}.`
    default:
      return `Recordar a ${patientName} que su hora estimada actual es ${eta}.`
  }
}

function buildNotificationContent(
  appointment: Appointment,
  type: NotificationTemplateType,
) {
  const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
  const scheduled = formatTime(appointment.scheduledStartAt)
  const eta = formatTime(getAppointmentEta(appointment))
  const delay = getDelayMinutes(appointment)

  switch (type) {
    case 'retraso':
      return {
        title: 'Actualizacion de horario',
        message: `${patientName}, tu cita de ${appointment.procedure.name} presenta un atraso de ${Math.max(delay, 8)} min. Nuevo horario estimado: ${eta}.`,
      }
    case 'adelanto':
      return {
        title: 'Tu cita puede adelantarse',
        message: `${patientName}, se libero un bloque previo y tu atencion de ${appointment.procedure.name} podria iniciar cerca de las ${eta}.`,
      }
    case 'recordatorio':
      return {
        title: 'Recordatorio de cita',
        message: `${patientName}, te recordamos tu cita de ${appointment.procedure.name} programada para las ${scheduled}.`,
      }
    case 'reprogramacion':
      return {
        title: 'Reprogramacion sugerida',
        message: `${patientName}, estamos proponiendo un nuevo bloque para tu atencion de ${appointment.procedure.name}. Hora estimada actual: ${eta}.`,
      }
    case 'cancelacion':
      return {
        title: 'Bloque cancelado',
        message: `${patientName}, tu bloque de ${appointment.procedure.name} fue cancelado y recepcion te contactara con una nueva alternativa.`,
      }
    case 'confirmacion':
    default:
      return {
        title: 'Cita confirmada',
        message: `${patientName}, tu cita de ${appointment.procedure.name} sigue confirmada para las ${scheduled}. ETA actual: ${eta}.`,
      }
  }
}

function getDelayMinutes(appointment: Appointment) {
  const scheduled = new Date(appointment.scheduledStartAt).getTime()
  const estimated = new Date(getAppointmentEta(appointment)).getTime()

  return Math.round((estimated - scheduled) / 60000)
}

function getStatusClass(status: string) {
  switch (status) {
    case 'en_atencion':
      return 'bg-sky-50 text-sky-700 ring-sky-600/20'
    case 'en_espera':
      return 'bg-amber-50 text-amber-700 ring-amber-600/20'
    case 'cancelada':
      return 'bg-rose-50 text-rose-700 ring-rose-600/20'
    case 'reprogramada':
      return 'bg-violet-50 text-violet-700 ring-violet-600/20'
    case 'finalizada':
      return 'bg-slate-100 text-slate-700 ring-slate-500/20'
    default:
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
  }
}

function formatStatus(status: string) {
  return status.replaceAll('_', ' ')
}

function addMinutes(value: string, minutes: number) {
  const date = new Date(value)
  date.setUTCMinutes(date.getUTCMinutes() + minutes)
  return date.toISOString()
}

function sameDayKey(value: string) {
  return value.slice(0, 10)
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

type PredictiveSignal = {
  label: string
  value: string
  impact: string | number
}

function AgendaTable({
  appointments,
  isLoading,
}: {
  appointments: Appointment[]
  isLoading: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th className="px-5 py-3 font-medium">Paciente</th>
            <th className="px-5 py-3 font-medium">Procedimiento</th>
            <th className="px-5 py-3 font-medium">Dentista</th>
            <th className="px-5 py-3 font-medium">Programada</th>
            <th className="px-5 py-3 font-medium">ETA</th>
            <th className="px-5 py-3 font-medium">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {isLoading ? (
            <tr>
              <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Cargando agenda...
                </span>
              </td>
            </tr>
          ) : appointments.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                No hay citas para la fecha o filtro seleccionado.
              </td>
            </tr>
          ) : (
            appointments.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 font-medium text-slate-900">
                  {item.patient.firstName} {item.patient.lastName}
                </td>
                <td className="px-5 py-4 text-slate-600">{item.procedure.name}</td>
                <td className="px-5 py-4 text-slate-600">
                  {item.dentist.firstName} {item.dentist.lastName}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {formatTime(item.scheduledStartAt)}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {formatTime(getAppointmentEta(item))}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getStatusClass(item.status)}`}
                  >
                    {formatStatus(item.status)}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

function App() {
  const today = normalizeToBusinessDay(formatDateInput(new Date()))
  const [activeSection, setActiveSection] = useState<SectionId>('resumen')
  const [search, setSearch] = useState('')
  const [selectedDate, setSelectedDate] = useState(today)
  const [calendarWindowStart, setCalendarWindowStart] = useState(today)
  const [patients, setPatients] = useState<Patient[]>([])
  const [dentists, setDentists] = useState<Dentist[]>([])
  const [procedures, setProcedures] = useState<Procedure[]>([])
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [didInitDate, setDidInitDate] = useState(false)
  const [selectedSimulationAppointmentId, setSelectedSimulationAppointmentId] =
    useState<string>('')
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<SimulationScenarioId>('procedimiento_extendido')
  const [simulationSeverity, setSimulationSeverity] = useState(3)
  const [selectedDentistEvents, setSelectedDentistEvents] = useState<DentistEventId[]>([])
  const [selectedNotificationAppointmentId, setSelectedNotificationAppointmentId] =
    useState<string>('')
  const [selectedNotificationType, setSelectedNotificationType] =
    useState<NotificationTemplateType>('retraso')
  const [isSendingNotification, setIsSendingNotification] = useState(false)
  const [notificationError, setNotificationError] = useState<string | null>(null)
  const [notificationSuccess, setNotificationSuccess] = useState<string | null>(null)

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true)
      setError(null)

      try {
        const [
          patientsData,
          dentistsData,
          proceduresData,
          appointmentsData,
          notificationsData,
        ] =
          await Promise.all([
            getPatients(),
            getDentists(),
            getProcedures(),
            getAppointments(),
            getNotifications(),
          ])

        setPatients(patientsData)
        setDentists(dentistsData)
        setProcedures(proceduresData)
        setAllAppointments(appointmentsData)
        setNotifications(notificationsData)

        if (!didInitDate) {
          const orderedAppointments = [...appointmentsData].sort((left, right) =>
            left.scheduledStartAt.localeCompare(right.scheduledStartAt),
          )

          if (orderedAppointments.length > 0) {
            const firstAppointmentDate = sameDayKey(
              orderedAppointments[0].scheduledStartAt,
            )
            const normalizedFirstAppointmentDate =
              normalizeToBusinessDay(firstAppointmentDate)
            setSelectedDate(normalizedFirstAppointmentDate)
            setCalendarWindowStart(normalizedFirstAppointmentDate)
          }

          setDidInitDate(true)
        }
      } catch (loadError) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'No se pudo cargar el dashboard'

        setError(message)
      } finally {
        setIsLoading(false)
      }
    }

    void loadDashboard()
  }, [didInitDate])

  const appointmentsForSelectedDate = useMemo(
    () =>
      allAppointments
        .filter((appointment) => sameDayKey(appointment.scheduledStartAt) === selectedDate)
        .sort((left, right) =>
          left.scheduledStartAt.localeCompare(right.scheduledStartAt),
        ),
    [allAppointments, selectedDate],
  )

  useEffect(() => {
    const source =
      appointmentsForSelectedDate.length > 0 ? appointmentsForSelectedDate : allAppointments

    if (
      source.length > 0 &&
      !source.some((appointment) => appointment.id === selectedSimulationAppointmentId)
    ) {
      setSelectedSimulationAppointmentId(source[0].id)
    }
  }, [allAppointments, appointmentsForSelectedDate, selectedSimulationAppointmentId])

  useEffect(() => {
    const source = [...allAppointments].sort((left, right) =>
      left.scheduledStartAt.localeCompare(right.scheduledStartAt),
    )

    if (
      source.length > 0 &&
      !source.some((appointment) => appointment.id === selectedNotificationAppointmentId)
    ) {
      setSelectedNotificationAppointmentId(source[0].id)
    }
  }, [allAppointments, selectedNotificationAppointmentId])

  const filteredAppointments = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return appointmentsForSelectedDate

    return appointmentsForSelectedDate.filter((appointment) => {
      const patient =
        `${appointment.patient.firstName} ${appointment.patient.lastName}`.toLowerCase()
      const dentist =
        `${appointment.dentist.firstName} ${appointment.dentist.lastName}`.toLowerCase()
      const procedure = appointment.procedure.name.toLowerCase()

      return (
        patient.includes(term) ||
        dentist.includes(term) ||
        procedure.includes(term) ||
        formatStatus(appointment.status).includes(term)
      )
    })
  }, [appointmentsForSelectedDate, search])

  const patientShowcaseRows = useMemo(() => {
    const source = [...allAppointments].sort((left, right) =>
      left.scheduledStartAt.localeCompare(right.scheduledStartAt),
    )
    const term = search.trim().toLowerCase()

    const rows = source.filter((appointment) => {
      if (!term) return true

      const patientName =
        `${appointment.patient.firstName} ${appointment.patient.lastName}`.toLowerCase()
      const justification =
        getLatestPrediction(appointment)?.inputSnapshot?.justification?.toLowerCase() ?? ''
      const status = getPatientSituation(appointment).toLowerCase()

      return (
        patientName.includes(term) ||
        (appointment.patient.documentNumber ?? '').toLowerCase().includes(term) ||
        justification.includes(term) ||
        status.includes(term)
      )
    })

    return rows.slice(0, 14)
  }, [allAppointments, search])

  const simulationBaseAppointment = useMemo(() => {
    const source =
      appointmentsForSelectedDate.length > 0 ? appointmentsForSelectedDate : allAppointments

    return (
      source.find((appointment) => appointment.id === selectedSimulationAppointmentId) ??
      source[0] ??
      null
    )
  }, [allAppointments, appointmentsForSelectedDate, selectedSimulationAppointmentId])

  const selectedScenario = useMemo(
    () =>
      simulationScenarios.find((scenario) => scenario.id === selectedScenarioId) ??
      simulationScenarios[0],
    [selectedScenarioId],
  )

  const selectedDentistEventItems = useMemo(
    () =>
      dentistEventsCatalog.filter((event) => selectedDentistEvents.includes(event.id)),
    [selectedDentistEvents],
  )

  const simulationPreview = useMemo(() => {
    if (!simulationBaseAppointment) return null

    const relatedAppointments = allAppointments
      .filter(
        (appointment) =>
          appointment.dentist.id === simulationBaseAppointment.dentist.id &&
          sameDayKey(appointment.scheduledStartAt) ===
            sameDayKey(simulationBaseAppointment.scheduledStartAt) &&
          appointment.scheduledStartAt >= simulationBaseAppointment.scheduledStartAt,
      )
      .sort((left, right) => left.scheduledStartAt.localeCompare(right.scheduledStartAt))

    const procedureFactor = Math.round(
      clamp(
        (simulationBaseAppointment.procedure.defaultDurationMinutes - 20) / 8,
        0,
        8,
      ),
    )
    const queuePressureFactor = Math.max(0, relatedAppointments.length - 1) * 2
    const specialtyFactor = simulationBaseAppointment.dentist.specialty
      ?.toLowerCase()
      .includes('endo')
      ? 3
      : 1
    const severityFactor = simulationSeverity * selectedScenario.baseMinutes
    const dentistReportedImpact = selectedDentistEventItems.reduce(
      (total, event) => total + event.impactMinutes,
      0,
    )
    const signedDelta =
      selectedScenario.direction *
      Math.round(severityFactor + procedureFactor + queuePressureFactor + specialtyFactor) +
      dentistReportedImpact
    const confidence = clamp(
      62 +
        simulationSeverity * 6 +
        procedureFactor * 2 +
        queuePressureFactor +
        specialtyFactor +
        selectedDentistEventItems.length * 3,
      58,
      97,
    )
    const notificationThreshold = 10

    const signals = [
      {
        label: 'Duracion base del procedimiento',
        value: `${simulationBaseAppointment.procedure.defaultDurationMinutes} min`,
        impact: procedureFactor,
      },
      {
        label: 'Presion de cola del dentista',
        value: `${relatedAppointments.length} citas enlazadas`,
        impact: queuePressureFactor,
      },
      {
        label: 'Escenario observado',
        value: selectedScenario.label,
        impact: selectedScenario.direction * severityFactor,
      },
      {
        label: 'Historial del especialista',
        value: simulationBaseAppointment.dentist.specialty ?? 'Odontologia general',
        impact: specialtyFactor,
      },
      {
        label: 'Registro del dentista',
        value:
          selectedDentistEventItems.length > 0
            ? selectedDentistEventItems.map((event) => event.label).join(', ')
            : 'Sin eventos manuales reportados',
        impact: dentistReportedImpact,
      },
    ]

    const impactedAppointments = relatedAppointments.map((appointment, index) => {
      const originalEta = getAppointmentEta(appointment)
      const cascadeDelta =
        signedDelta >= 0
          ? Math.max(0, signedDelta - index * 2)
          : Math.min(0, signedDelta + index * 2)
      const predictedEta = addMinutes(originalEta, cascadeDelta)

      return {
        id: appointment.id,
        patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
        procedureName: appointment.procedure.name,
        originalEta,
        predictedEta,
        deltaMinutes: cascadeDelta,
      }
    })

    const target = impactedAppointments[0]
    const needsNotification =
      Boolean(target) &&
      Math.abs(target.deltaMinutes) >= notificationThreshold &&
      confidence >= 70
    const notificationTitle =
      target?.deltaMinutes && target.deltaMinutes > 0
        ? 'Actualizacion de horario estimado'
        : 'La atencion podria adelantarse'
    const notificationMessage = target
      ? `${target.patientName}, el motor predictivo detecto ${selectedScenario.description.toLowerCase()} y ajusto su ETA de ${formatTime(
          target.originalEta,
        )} a ${formatTime(target.predictedEta)}.`
      : 'No hay cita seleccionada para simular.'
    const modelExplanation = `El modelo combina duracion historica del procedimiento, carga del dentista, escenario observado, eventos reportados por el dentista y severidad actual para estimar una variacion de ${
      signedDelta > 0 ? '+' : ''
    }${signedDelta} minutos con ${confidence}% de confianza.`

    return {
      baseAppointment: simulationBaseAppointment,
      impactedAppointments,
      originalEta: getAppointmentEta(simulationBaseAppointment),
      predictedEta: addMinutes(getAppointmentEta(simulationBaseAppointment), signedDelta),
      signedDelta,
      confidence,
      notificationThreshold,
      selectedScenario,
      signals,
      needsNotification,
      notificationTitle,
      notificationMessage,
      modelExplanation,
    }
  }, [
    allAppointments,
    selectedDentistEventItems,
    selectedScenario,
    simulationBaseAppointment,
    simulationSeverity,
  ])

  const stats = useMemo(
    () => [
      {
        label: 'Citas del dia',
        value: String(appointmentsForSelectedDate.length).padStart(2, '0'),
        helper:
          appointmentsForSelectedDate.length > 0
            ? `${filteredAppointments.length} visibles`
            : 'Sin citas agendadas',
        tone: 'text-emerald-600',
      },
      {
        label: 'Pacientes',
        value: String(patients.length).padStart(2, '0'),
        helper: 'Registrados en la base',
        tone: 'text-sky-600',
      },
      {
        label: 'Dentistas',
        value: String(dentists.length).padStart(2, '0'),
        helper: 'Disponibles en catalogo',
        tone: 'text-violet-600',
      },
      {
        label: 'Procedimientos',
        value: String(procedures.length).padStart(2, '0'),
        helper: 'Tipos de atencion activos',
        tone: 'text-amber-600',
      },
    ],
    [
      appointmentsForSelectedDate.length,
      dentists.length,
      filteredAppointments.length,
      patients.length,
      procedures.length,
    ],
  )

  const timeline = useMemo(() => {
    if (simulationPreview?.impactedAppointments.length) {
      return simulationPreview.impactedAppointments.slice(0, 3).map((item) => ({
        time: formatTime(item.predictedEta),
        text: `${item.patientName} - ${item.procedureName}`,
        tone: 'text-sky-700',
      }))
    }

    return filteredAppointments.slice(0, 3).map((appointment) => ({
      time: formatTime(getAppointmentEta(appointment)),
      text: `${appointment.patient.firstName} ${appointment.patient.lastName} - ${getLatestPrediction(appointment)?.inputSnapshot?.justification ?? appointment.procedure.name}`,
      tone:
        appointment.status === 'cancelada'
          ? 'text-rose-700'
          : appointment.status === 'en_espera'
            ? 'text-amber-700'
            : 'text-sky-700',
    }))
  }, [filteredAppointments, simulationPreview])

  const notificationFeed = useMemo(() => {
    const items = filteredAppointments.slice(0, 10).map((appointment, index) => {
      const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
      const eta = formatTime(getAppointmentEta(appointment))
      const scheduled = formatTime(appointment.scheduledStartAt)
      const predictiveReason =
        getLatestPrediction(appointment)?.inputSnapshot?.justification

      if (appointment.status === 'cancelada') {
        return {
          id: `notif-${appointment.id}`,
          title: 'Cancelacion registrada',
          description: `${patientName} cancelo su atencion de ${appointment.procedure.name}. El equipo ya puede proponer una nueva hora.`,
          meta: predictiveReason ?? 'Canal: push y correo',
          tone: 'border-rose-200 bg-rose-50 text-rose-700',
        }
      }

      if (appointment.status === 'reprogramada') {
        return {
          id: `notif-${appointment.id}`,
          title: 'Horario actualizado',
          description: `${patientName} fue movido a un nuevo ETA de ${eta}. La recepcion ya puede confirmar el cambio.`,
          meta: predictiveReason ?? 'Canal: push al paciente',
          tone: 'border-violet-200 bg-violet-50 text-violet-700',
        }
      }

      if (appointment.status === 'en_espera' || appointment.status === 'en_atencion') {
        return {
          id: `notif-${appointment.id}`,
          title: 'Seguimiento en tiempo real',
          description: `${patientName} mantiene seguimiento activo. Hora programada ${scheduled}, ETA actual ${eta}.`,
          meta: predictiveReason ?? 'Canal: push operativo',
          tone: 'border-amber-200 bg-amber-50 text-amber-700',
        }
      }

      return {
        id: `notif-${appointment.id}`,
        title: index % 2 === 0 ? 'Recordatorio enviado' : 'Cita confirmada',
        description:
          index % 2 === 0
            ? `${patientName} recibio recordatorio para ${appointment.procedure.name} a las ${scheduled}.`
            : `${patientName} confirmo su asistencia para ${appointment.procedure.name} con ETA ${eta}.`,
        meta:
          predictiveReason ??
          (index % 2 === 0 ? 'Canal: push y WhatsApp' : 'Canal: push'),
        tone: 'border-slate-200 text-slate-600',
      }
    })

    if (simulationPreview?.needsNotification) {
      items.unshift({
        id: `prediction-${simulationPreview.baseAppointment.id}`,
        title: simulationPreview.notificationTitle,
        description: `${simulationPreview.notificationMessage} Confianza del modelo: ${simulationPreview.confidence}%.`,
        meta: `Regla aplicada: desvio >= ${simulationPreview.notificationThreshold} min`,
        tone: 'border-violet-200 bg-violet-50 text-violet-700',
      })
    }

    if (items.length === 0) {
      items.push({
        id: 'empty',
        title: 'Sin eventos',
        description: 'Aun no hay notificaciones para la fecha seleccionada.',
        meta: 'Sin mensajes pendientes',
        tone: 'border-slate-200 text-slate-600',
      })
    }

    return items
  }, [filteredAppointments, simulationPreview])

  const selectedAppointmentPrediction = useMemo(() => {
    if (!simulationBaseAppointment) return null

    return getLatestPrediction(simulationBaseAppointment)
  }, [simulationBaseAppointment])

  const notificationAppointment = useMemo(
    () =>
      allAppointments.find(
        (appointment) => appointment.id === selectedNotificationAppointmentId,
      ) ?? null,
    [allAppointments, selectedNotificationAppointmentId],
  )

  const notificationDraft = useMemo(() => {
    if (!notificationAppointment) return null

    return buildNotificationContent(notificationAppointment, selectedNotificationType)
  }, [notificationAppointment, selectedNotificationType])

  const simulationNotificationType = useMemo<NotificationTemplateType>(() => {
    if (!simulationPreview) return 'retraso'

    if (simulationPreview.signedDelta < 0) {
      return 'adelanto'
    }

    return simulationPreview.needsNotification ? 'retraso' : 'confirmacion'
  }, [simulationPreview])

  const simulationNotificationDraft = useMemo(() => {
    if (!simulationPreview) return null

    return buildNotificationContent(
      simulationPreview.baseAppointment,
      simulationNotificationType,
    )
  }, [simulationNotificationType, simulationPreview])

  async function handleSendNotification(
    appointment: Appointment,
    type: NotificationTemplateType,
  ) {
    const draft = buildNotificationContent(appointment, type)

    setIsSendingNotification(true)
    setNotificationError(null)
    setNotificationSuccess(null)

    try {
      const createdNotification = await createNotification({
        patientId: appointment.patient.id,
        appointmentId: appointment.id,
        type,
        title: draft.title,
        message: draft.message,
      })

      setNotifications((current) => [createdNotification, ...current])
      setSelectedNotificationAppointmentId(appointment.id)
      setSelectedNotificationType(type)
      setNotificationSuccess(
        `Notificacion enviada para ${appointment.patient.firstName} ${appointment.patient.lastName}.`,
      )
    } catch (sendError) {
      setNotificationError(
        sendError instanceof Error
          ? sendError.message
          : 'No fue posible enviar la notificacion',
      )
    } finally {
      setIsSendingNotification(false)
    }
  }

  const appointmentsByDay = useMemo(() => {
    const byDay = new Map<string, Appointment[]>()

    allAppointments.forEach((appointment) => {
      const dateKey = sameDayKey(appointment.scheduledStartAt)
      const current = byDay.get(dateKey) ?? []
      current.push(appointment)
      byDay.set(dateKey, current)
    })

    byDay.forEach((items, key) => {
      byDay.set(
        key,
        [...items].sort((left, right) =>
          left.scheduledStartAt.localeCompare(right.scheduledStartAt),
        ),
      )
    })

    return byDay
  }, [allAppointments])

  const calendarDays = useMemo(() => {
    return Array.from({ length: 30 }, (_, index) => {
      const dateKey = addBusinessDays(calendarWindowStart, index)
      const items = appointmentsByDay.get(dateKey) ?? []

      return {
        dateKey,
        items,
        delayedCount: items.filter((appointment) => getDelayMinutes(appointment) > 0)
          .length,
        aheadCount: items.filter((appointment) => getDelayMinutes(appointment) < 0)
          .length,
      }
    })
  }, [appointmentsByDay, calendarWindowStart])

  const agendaAppointmentsForSelectedDay = useMemo(() => {
    const source = appointmentsByDay.get(normalizeToBusinessDay(selectedDate)) ?? []
    const term = search.trim().toLowerCase()

    if (!term) return source

    return source.filter((appointment) => {
      const patient =
        `${appointment.patient.firstName} ${appointment.patient.lastName}`.toLowerCase()
      const dentist =
        `${appointment.dentist.firstName} ${appointment.dentist.lastName}`.toLowerCase()
      const procedure = appointment.procedure.name.toLowerCase()

      return (
        patient.includes(term) ||
        dentist.includes(term) ||
        procedure.includes(term) ||
        formatStatus(appointment.status).includes(term)
      )
    })
  }, [appointmentsByDay, search, selectedDate])

  const renderOverview = () => (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <article
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">{item.label}</p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <span className="text-3xl font-semibold text-slate-950">{item.value}</span>
              <span className={`text-sm font-medium ${item.tone}`}>{item.helper}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]">
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Agenda del dia</h3>
              <p className="mt-1 text-sm text-slate-500">
                Vista operativa para {formatDateLabel(selectedDate)}.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm font-medium text-sky-700"
              onClick={() => setActiveSection('agenda')}
            >
              Ver agenda completa
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <AgendaTable appointments={filteredAppointments} isLoading={isLoading} />
        </section>

        <section className="space-y-6">
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-sky-50 p-2 text-sky-700">
                <Clock3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-950">Estado del flujo</h3>
                <p className="text-sm text-slate-500">
                  Resumen operativo y recalculo de tiempos en vivo.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {timeline.length === 0 ? (
                <div className="rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-500">
                  No hay hitos operativos para mostrar en la fecha seleccionada.
                </div>
              ) : (
                timeline.map(({ time, text, tone }) => (
                  <div
                    key={`${time}-${text}`}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 px-4 py-3"
                  >
                    <span className="mt-0.5 text-sm font-semibold text-slate-950">
                      {time}
                    </span>
                    <p className={`text-sm ${tone}`}>{text}</p>
                  </div>
                ))
              )}
            </div>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-950">
                  Prediccion operativa
                </h3>
                <p className="text-sm text-slate-500">
                  Proyeccion de ETA segun comportamiento reciente de la agenda.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  ETA original
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {simulationPreview
                    ? formatTime(simulationPreview.originalEta)
                    : '--:--'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  ETA recalculado
                </p>
                <p className="mt-2 text-2xl font-semibold text-sky-700">
                  {simulationPreview
                    ? formatTime(simulationPreview.predictedEta)
                    : '--:--'}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-sky-700"
              onClick={() => setActiveSection('atenciones')}
            >
              Ver detalle operativo
              <ChevronRight className="h-4 w-4" />
            </button>
          </article>
        </section>
      </div>
    </>
  )

  const renderAgenda = () => (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">
                Calendario de 30 dias
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Vista tipo Outlook para recepcion con todos los pacientes agendados por
                dia.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                onClick={() =>
                  setCalendarWindowStart(addBusinessDays(calendarWindowStart, -30))
                }
              >
                <ChevronLeft className="h-4 w-4" />
                30 dias
              </button>
              <div className="rounded-lg bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700">
                {formatDateShort(calendarDays[0]?.dateKey ?? calendarWindowStart)} al{' '}
                {formatDateShort(
                  calendarDays[calendarDays.length - 1]?.dateKey ?? calendarWindowStart,
                )}
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                onClick={() =>
                  setCalendarWindowStart(addBusinessDays(calendarWindowStart, 30))
                }
              >
                30 dias
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          {['Lun', 'Mar', 'Mie', 'Jue', 'Vie'].map((label) => (
            <div key={label} className="border-r border-slate-200 px-4 py-3 last:border-r-0">
              {label}
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="px-5 py-10 text-center text-slate-500">
            <span className="inline-flex items-center gap-2">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Cargando calendario...
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-5">
            {calendarDays.map((day) => {
              const isSelected =
                day.dateKey === normalizeToBusinessDay(selectedDate)

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(day.dateKey)}
                  className={`min-h-[180px] border-r border-b border-slate-200 p-3 text-left align-top transition last:border-r-0 ${
                    isSelected ? 'bg-sky-50' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        {formatDateShort(day.dateKey)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatWeekdayShort(day.dateKey)}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {day.items.length}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {day.items.length === 0 ? (
                      <p className="text-xs text-slate-400">Sin pacientes</p>
                    ) : (
                      day.items.slice(0, 3).map((appointment) => {
                        const delay = getDelayMinutes(appointment)

                        return (
                          <div
                            key={appointment.id}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                          >
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {appointment.patient.firstName} {appointment.patient.lastName}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatTime(appointment.scheduledStartAt)} / ETA{' '}
                              {formatTime(getAppointmentEta(appointment))}
                            </p>
                            <p
                              className={`mt-1 text-[11px] font-semibold ${
                                delay > 0
                                  ? 'text-amber-700'
                                  : delay < 0
                                    ? 'text-emerald-700'
                                    : 'text-slate-500'
                              }`}
                            >
                              {delay > 0
                                ? `+${delay} min`
                                : delay < 0
                                  ? `${delay} min`
                                  : 'sin cambio'}
                            </p>
                          </div>
                        )
                      })
                    )}

                    {day.items.length > 3 ? (
                      <p className="text-xs font-medium text-sky-700">
                        +{day.items.length - 3} pacientes mas
                      </p>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">
                Pacientes del dia
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {formatDateLabel(selectedDate)} con hora programada, hora estimada y estado.
              </p>
            </div>

            <div className="flex gap-3 text-sm">
              <span className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
                Total: {appointmentsByDay.get(selectedDate)?.length ?? 0}
              </span>
              <span className="rounded-lg bg-amber-50 px-3 py-2 text-amber-700">
                Atrasos: {
                  (appointmentsByDay.get(selectedDate) ?? []).filter(
                    (appointment) => getDelayMinutes(appointment) > 0,
                  ).length
                }
              </span>
              <span className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700">
                Adelantos: {
                  (appointmentsByDay.get(selectedDate) ?? []).filter(
                    (appointment) => getDelayMinutes(appointment) < 0,
                  ).length
                }
              </span>
            </div>
          </div>
        </div>

        <AgendaTable
          appointments={agendaAppointmentsForSelectedDay}
          isLoading={isLoading}
        />
      </section>
    </div>
  )

  const renderPatients = () => (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="text-lg font-semibold text-slate-950">Pacientes</h3>
        <p className="mt-1 text-sm text-slate-500">
          Casos activos con contexto operativo, ajuste predictivo y mensaje sugerido.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Paciente</th>
              <th className="px-5 py-3 font-medium">Fecha</th>
              <th className="px-5 py-3 font-medium">Situacion</th>
              <th className="px-5 py-3 font-medium">Programada</th>
              <th className="px-5 py-3 font-medium">Hora estimada</th>
              <th className="px-5 py-3 font-medium">Justificacion predictiva</th>
              <th className="px-5 py-3 font-medium">Notificacion sugerida</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Cargando pacientes...
                  </span>
                </td>
              </tr>
            ) : patientShowcaseRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  No hay pacientes que coincidan con el filtro actual.
                </td>
              </tr>
            ) : (
              patientShowcaseRows.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-medium text-slate-900">
                    <div>
                      <p>
                        {appointment.patient.firstName} {appointment.patient.lastName}
                      </p>
                      <p className="mt-1 text-xs font-normal text-slate-500">
                        {appointment.patient.documentType ?? '--'}{' '}
                        {appointment.patient.documentNumber ?? ''}
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatDateShort(sameDayKey(appointment.scheduledStartAt))}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getSituationClass(
                        appointment,
                      )}`}
                    >
                      {getPatientSituation(appointment)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatTime(appointment.scheduledStartAt)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatTime(getAppointmentEta(appointment))}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <div className="max-w-sm">
                      <p>
                        {getLatestPrediction(appointment)?.inputSnapshot?.justification ??
                          'Sin ajuste relevante.'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {appointment.procedure.name} con {appointment.dentist.firstName}{' '}
                        {appointment.dentist.lastName}
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <div className="max-w-md">
                      <p>{getSuggestedNotification(appointment)}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Canal sugerido: push, WhatsApp o correo segun prioridad.
                      </p>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )

  const renderAtenciones = () => (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(360px,1fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-sky-50 p-2 text-sky-700">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-950">
              Atencion y prediccion
            </h3>
            <p className="text-sm text-slate-500">
              El motor proyecta impactos en la agenda y decide si informar al paciente.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
            <span className="mb-2 block font-medium text-slate-900">Cita base</span>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none"
              value={selectedSimulationAppointmentId}
              onChange={(event) =>
                setSelectedSimulationAppointmentId(event.target.value)
              }
            >
              {(appointmentsForSelectedDate.length > 0
                ? appointmentsForSelectedDate
                : allAppointments
              ).map((appointment) => (
                <option key={appointment.id} value={appointment.id}>
                  {appointment.patient.firstName} {appointment.patient.lastName} -{' '}
                  {appointment.procedure.name}
                </option>
              ))}
            </select>
          </label>

          <label className="rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
            <span className="mb-2 block font-medium text-slate-900">Evento detectado</span>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none"
              value={selectedScenarioId}
              onChange={(event) =>
                setSelectedScenarioId(event.target.value as SimulationScenarioId)
              }
            >
              {simulationScenarios.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>
                  {scenario.label}
                </option>
              ))}
            </select>
            <p className="mt-3 text-xs text-slate-500">
              {selectedScenario.description}
            </p>
          </label>
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 p-4 text-sm text-slate-600">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-slate-900">Severidad observada</p>
              <p className="mt-1 text-xs text-slate-500">
                Ajusta la intensidad del evento detectado por el motor en tiempo real.
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              Nivel {simulationSeverity}/5
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={simulationSeverity}
            onChange={(event) => setSimulationSeverity(Number(event.target.value))}
            className="mt-4 w-full accent-sky-600"
          />
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Registro del dentista
              </p>
              <p className="mt-1 text-xs text-slate-500">
                El dentista marca lo que ocurrió durante la atención y el modelo lo
                usa para recalcular el atraso esperado.
              </p>
            </div>
            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              {selectedDentistEventItems.length} eventos activos
            </span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {dentistEventsCatalog.map((event) => {
              const checked = selectedDentistEvents.includes(event.id)

              return (
                <label
                  key={event.id}
                  className={`rounded-lg border px-4 py-3 transition ${
                    checked
                      ? 'border-violet-200 bg-violet-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-violet-600"
                      checked={checked}
                      onChange={() =>
                        setSelectedDentistEvents((current) =>
                          checked
                            ? current.filter((item) => item !== event.id)
                            : [...current, event.id],
                        )
                      }
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{event.label}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {event.description}
                      </p>
                      <p
                        className={`mt-2 text-xs font-semibold ${
                          event.impactMinutes < 0
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        Impacto estimado: {event.impactMinutes > 0 ? '+' : ''}
                        {event.impactMinutes} min
                      </p>
                    </div>
                  </div>
                </label>
              )
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Cita seleccionada
            </p>
            <p className="mt-2 font-semibold text-slate-950">
              {simulationPreview
                ? `${simulationPreview.baseAppointment.patient.firstName} ${simulationPreview.baseAppointment.patient.lastName}`
                : 'Sin citas'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {simulationPreview?.baseAppointment.procedure.name ?? 'Selecciona una cita'}
            </p>
          </article>

          <article className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              ETA original
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">
              {simulationPreview ? formatTime(simulationPreview.originalEta) : '--:--'}
            </p>
          </article>

          <article className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              ETA recalculado
            </p>
            <p className="mt-2 text-2xl font-semibold text-sky-700">
              {simulationPreview ? formatTime(simulationPreview.predictedEta) : '--:--'}
            </p>
          </article>

          <article className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Confianza del modelo
            </p>
            <p className="mt-2 text-2xl font-semibold text-violet-700">
              {simulationPreview ? `${simulationPreview.confidence}%` : '--'}
            </p>
          </article>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-950">Explicacion del motor</p>
          <p className="mt-2 text-sm text-slate-600">
            {selectedAppointmentPrediction?.inputSnapshot?.justification ??
              simulationPreview?.modelExplanation ??
              'Selecciona una cita para ver la explicacion del modelo.'}
          </p>
        </div>
      </section>

      <section className="space-y-6">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Citas impactadas</h3>
              <p className="text-sm text-slate-500">
                Señales y propagacion del ETA recalculado.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {(selectedAppointmentPrediction?.inputSnapshot?.factors?.length
              ? selectedAppointmentPrediction.inputSnapshot.factors.map((factor) => ({
                  label: factor.label,
                  value: 'Prediccion persistida',
                  impact: factor.impact,
                }))
              : simulationPreview?.signals ?? []
            ).map((signal: PredictiveSignal) => (
              <div
                key={signal.label}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{signal.label}</p>
                  <p className="mt-1 text-sm text-slate-500">{signal.value}</p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    String(signal.impact).startsWith('-')
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {signal.impact} min
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {simulationPreview?.impactedAppointments.length ? (
              simulationPreview.impactedAppointments.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 px-4 py-3"
                >
                  <p className="font-medium text-slate-900">{item.patientName}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.procedureName}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {formatTime(item.originalEta)} {'->'} {formatTime(item.predictedEta)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Ajuste aplicado: {item.deltaMinutes > 0 ? '+' : ''}
                    {item.deltaMinutes} min
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-500">
                No hay citas para mostrar en el analisis actual.
              </div>
            )}
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-950">
                Notificacion generada
              </h3>
              <p className="text-sm text-slate-500">
                Decision automatica de envio basada en ETA, confianza y umbral.
              </p>
            </div>
          </div>

          <div
            className={`mt-5 rounded-xl border p-4 ${
              simulationPreview?.needsNotification
                ? 'border-violet-200 bg-violet-50'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <p className="text-sm font-semibold text-slate-950">
              {simulationPreview?.notificationTitle ?? 'Sin proyeccion activa'}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {simulationPreview?.needsNotification
                ? simulationPreview.notificationMessage
                : 'El cambio actual no supera el umbral minimo para disparar una notificacion.'}
            </p>
            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">
              Estado actual: {simulationPreview?.needsNotification ? 'Notificar' : 'No notificar'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Umbral configurado: {simulationPreview?.notificationThreshold ?? 10} min.
              Confianza minima: 70%.
            </p>

            {simulationNotificationDraft ? (
              <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Mensaje a enviar
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-950">
                  {simulationNotificationDraft.title}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {simulationNotificationDraft.message}
                </p>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!simulationPreview || isSendingNotification}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                onClick={() => {
                  if (!simulationPreview) return

                  void handleSendNotification(
                    simulationPreview.baseAppointment,
                    simulationNotificationType,
                  )
                }}
              >
                {isSendingNotification ? 'Enviando...' : 'Enviar notificacion al paciente'}
              </button>

              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                onClick={() => {
                  if (simulationPreview) {
                    setSelectedNotificationAppointmentId(
                      simulationPreview.baseAppointment.id,
                    )
                    setSelectedNotificationType(simulationNotificationType)
                  }

                  setActiveSection('notificaciones')
                }}
              >
                Ver bandeja
              </button>
            </div>
          </div>
        </article>
      </section>
    </div>
  )

  const renderNotifications = () => (
    <div className="grid gap-6 xl:grid-cols-[minmax(360px,420px)_minmax(0,1fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-950">
              Enviar al telefono del paciente
            </h3>
            <p className="text-sm text-slate-500">
              Recepcion genera el mensaje y la app movil del paciente lo recibe.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block text-sm text-slate-600">
            <span className="mb-2 block font-medium text-slate-900">Cita objetivo</span>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none"
              value={selectedNotificationAppointmentId}
              onChange={(event) =>
                setSelectedNotificationAppointmentId(event.target.value)
              }
            >
              {allAppointments
                .slice()
                .sort((left, right) =>
                  left.scheduledStartAt.localeCompare(right.scheduledStartAt),
                )
                .map((appointment) => (
                  <option key={appointment.id} value={appointment.id}>
                    {appointment.patient.firstName} {appointment.patient.lastName} -{' '}
                    {appointment.procedure.name}
                  </option>
                ))}
            </select>
          </label>

          <label className="block text-sm text-slate-600">
            <span className="mb-2 block font-medium text-slate-900">
              Tipo de notificacion
            </span>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none"
              value={selectedNotificationType}
              onChange={(event) =>
                setSelectedNotificationType(event.target.value as NotificationTemplateType)
              }
            >
              <option value="retraso">Retraso</option>
              <option value="adelanto">Adelanto</option>
              <option value="recordatorio">Recordatorio</option>
              <option value="confirmacion">Confirmacion</option>
              <option value="reprogramacion">Reprogramacion</option>
              <option value="cancelacion">Cancelacion</option>
            </select>
          </label>

          <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">
              Vista previa
            </p>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              {notificationDraft?.title ?? 'Selecciona una cita'}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {notificationDraft?.message ??
                'Selecciona una cita y un tipo para previsualizar el mensaje.'}
            </p>
          </div>

          <button
            type="button"
            disabled={!notificationAppointment || isSendingNotification}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            onClick={async () => {
              if (!notificationAppointment || !notificationDraft) return

              await handleSendNotification(
                notificationAppointment,
                selectedNotificationType,
              )
            }}
          >
            {isSendingNotification ? 'Enviando...' : 'Enviar al paciente'}
          </button>

          {notificationSuccess ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notificationSuccess}
            </div>
          ) : null}

          {notificationError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {notificationError}
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-50 p-2 text-violet-700">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-950">Bandeja enviada</h3>
            <p className="text-sm text-slate-500">
              Mensajes persistidos que ya puede leer el paciente en el telefono.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {notifications.length === 0 ? (
            <article className="rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-500">
              Aun no se han enviado notificaciones desde recepcion.
            </article>
          ) : (
            notifications.map((item) => (
              <article
                key={item.id}
                className={`rounded-lg border px-4 py-3 ${
                  item.type === 'retraso'
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : item.type === 'adelanto'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : item.type === 'cancelacion'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : item.type === 'reprogramacion'
                          ? 'border-violet-200 bg-violet-50 text-violet-700'
                          : 'border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-sm">{item.message}</p>
                    <p className="mt-2 text-xs font-medium uppercase tracking-wide opacity-80">
                      {item.patient.firstName} {item.patient.lastName} ·{' '}
                      {item.appointment?.procedure.name ?? 'Sin cita asociada'} ·{' '}
                      {item.status}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-slate-500">
                    {formatTime(item.sentAt ?? item.createdAt)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="mt-6 space-y-4">
          {notificationFeed.map((item) => (
            <article
              key={item.id}
              className={`rounded-lg border px-4 py-3 ${item.tone}`}
            >
              <p className="font-medium">{item.title}</p>
              <p className="mt-1 text-sm">{item.description}</p>
              <p className="mt-2 text-xs font-medium uppercase tracking-wide opacity-80">
                {item.meta}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border-r border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-[#f1f1f3] px-6 py-5">
            <img
              src={brandLogo}
              alt="SmartDent"
              className="h-14 w-auto max-w-full object-contain"
            />
            <p className="mt-1 text-sm text-slate-500">
              Agenda inteligente y seguimiento predictivo
            </p>
          </div>

          <nav className="space-y-1 px-4 py-5">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                  activeSection === id
                    ? 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>

          <div className="px-4 pb-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-900">Motor predictivo</p>
              <p className="mt-1 text-sm text-slate-500">
                La seccion de atenciones recalcula ETAs y anticipa mensajes para el
                paciente.
              </p>
            </div>
          </div>
        </aside>

        <main className="flex min-h-screen flex-col">
          <header className="border-b border-slate-200 bg-white px-6 py-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Panel de recepcion
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-950">
                  Gestion inteligente de citas
                </h2>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="flex min-w-[280px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                  <Search className="h-4 w-4" />
                  <input
                    className="w-full border-none bg-transparent outline-none placeholder:text-slate-400"
                    placeholder="Buscar paciente, dentista o cita"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>

                <label className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                  <input
                    type="date"
                    className="border-none bg-transparent outline-none"
                    value={selectedDate}
                    onChange={(event) => {
                      const nextDate = normalizeToBusinessDay(event.target.value)
                      setSelectedDate(nextDate)
                      setCalendarWindowStart(nextDate)
                    }}
                  />
                </label>

                <button
                  type="button"
                  className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
                  onClick={() => {
                    setSelectedDate(today)
                    setCalendarWindowStart(today)
                  }}
                >
                  Ir a hoy
                </button>
              </div>
            </div>
          </header>

          <section className="space-y-6 p-6">
            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}. Verifica que la API este activa en <code>{getApiBaseUrl()}</code>.
              </div>
            ) : null}

            {activeSection === 'resumen' ? renderOverview() : null}
            {activeSection === 'agenda' ? renderAgenda() : null}
            {activeSection === 'pacientes' ? renderPatients() : null}
            {activeSection === 'atenciones' ? renderAtenciones() : null}
            {activeSection === 'notificaciones' ? renderNotifications() : null}
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
