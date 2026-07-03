import { StatusBar } from 'expo-status-bar'
import Constants from 'expo-constants'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

type Patient = {
  id: string
  firstName: string
  lastName: string
  documentNumber?: string | null
  email?: string | null
  phone?: string | null
}

type Dentist = {
  id: string
  firstName: string
  lastName: string
  specialty: string | null
}

type Procedure = {
  id: string
  name: string
}

type PredictionSnapshot = {
  justification?: string
  confidence?: number
}

type Prediction = {
  id: string
  delayMinutes: number
  inputSnapshot: PredictionSnapshot | null
}

type NotificationItem = {
  id: string
  patientId: string
  appointmentId: string | null
  type: string
  title: string
  message: string
  status: string
  scheduledFor: string | null
  sentAt: string | null
  readAt: string | null
  createdAt: string
  patient: Patient
  appointment: Appointment | null
}

type Appointment = {
  id: string
  status: string
  scheduledStartAt: string
  scheduledEndAt: string
  estimatedStartAt: string | null
  estimatedEndAt: string | null
  patient: Patient
  dentist: Dentist
  procedure: Procedure
  predictions: Prediction[]
}

const DEFAULT_API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3010/api' : 'http://localhost:3010/api'
const BRAND_BACKGROUND = '#f3f4f6'
const brandLogo = require('./assets/logo.png')
const DEMO_PATIENT_DOCUMENT = 'PAC-1001'
const DEBUG_SERVER_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:7777/event' : 'http://172.20.10.2:7777/event'
const DEBUG_SESSION_ID = 'mobile-notification-popup'

type NotificationsModule = typeof import('expo-notifications')

let notificationsModulePromise: Promise<NotificationsModule | null> | null = null
const IS_EXPO_GO =
  Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo'

const fallbackAppointments: Appointment[] = [
  {
    id: 'fallback-1',
    status: 'confirmada',
    scheduledStartAt: '2026-06-29T09:00:00.000Z',
    scheduledEndAt: '2026-06-29T09:30:00.000Z',
    estimatedStartAt: '2026-06-29T09:00:00.000Z',
    estimatedEndAt: '2026-06-29T09:30:00.000Z',
    patient: {
      id: 'patient-1',
      firstName: 'Maria',
      lastName: 'Lopez',
      documentNumber: DEMO_PATIENT_DOCUMENT,
      email: 'maria.lopez@clinica.local',
      phone: '+56933333333',
    },
    dentist: {
      id: 'dentist-2',
      firstName: 'Maria',
      lastName: 'Soto',
      specialty: 'Odontologia general',
    },
    procedure: {
      id: 'procedure-2',
      name: 'Limpieza dental',
    },
    predictions: [
      {
        id: 'prediction-1',
        delayMinutes: 0,
        inputSnapshot: {
          justification:
            'Sin desvio relevante. La agenda mantiene un flujo estable para la primera atencion de la manana.',
          confidence: 92,
        },
      },
    ],
  },
  {
    id: 'fallback-2',
    status: 'en_espera',
    scheduledStartAt: '2026-06-30T11:00:00.000Z',
    scheduledEndAt: '2026-06-30T12:00:00.000Z',
    estimatedStartAt: '2026-06-30T11:18:00.000Z',
    estimatedEndAt: '2026-06-30T12:18:00.000Z',
    patient: {
      id: 'patient-1',
      firstName: 'Maria',
      lastName: 'Lopez',
      documentNumber: DEMO_PATIENT_DOCUMENT,
      email: 'maria.lopez@clinica.local',
      phone: '+56933333333',
    },
    dentist: {
      id: 'dentist-1',
      firstName: 'Carlos',
      lastName: 'Rios',
      specialty: 'Endodoncia',
    },
    procedure: {
      id: 'procedure-1',
      name: 'Endodoncia',
    },
    predictions: [
      {
        id: 'prediction-2',
        delayMinutes: 18,
        inputSnapshot: {
          justification:
            'La endodoncia previa se extendio y el sistema recalculo un atraso para reducir la espera en recepcion.',
          confidence: 88,
        },
      },
    ],
  },
  {
    id: 'fallback-3',
    status: 'programada',
    scheduledStartAt: '2026-07-02T14:15:00.000Z',
    scheduledEndAt: '2026-07-02T14:35:00.000Z',
    estimatedStartAt: '2026-07-02T14:09:00.000Z',
    estimatedEndAt: '2026-07-02T14:29:00.000Z',
    patient: {
      id: 'patient-1',
      firstName: 'Maria',
      lastName: 'Lopez',
      documentNumber: DEMO_PATIENT_DOCUMENT,
      email: 'maria.lopez@clinica.local',
      phone: '+56933333333',
    },
    dentist: {
      id: 'dentist-3',
      firstName: 'Valentina',
      lastName: 'Mora',
      specialty: 'Ortodoncia',
    },
    procedure: {
      id: 'procedure-3',
      name: 'Ortodoncia',
    },
    predictions: [
      {
        id: 'prediction-3',
        delayMinutes: -6,
        inputSnapshot: {
          justification:
            'Se libero un bloque previo y la cita podria adelantarse algunos minutos.',
          confidence: 80,
        },
      },
    ],
  },
]

const fallbackNotifications: NotificationItem[] = [
  {
    id: 'notification-1',
    patientId: 'patient-1',
    appointmentId: 'fallback-2',
    type: 'retraso',
    title: 'Actualizacion de horario',
    message:
      'Maria, tu cita de Endodoncia presenta un atraso de 18 min. Nuevo horario estimado: 11:18.',
    status: 'enviada',
    scheduledFor: '2026-06-30T11:00:00.000Z',
    sentAt: '2026-06-30T10:42:00.000Z',
    readAt: null,
    createdAt: '2026-06-30T10:42:00.000Z',
    patient: fallbackAppointments[0].patient,
    appointment: fallbackAppointments[1],
  },
  {
    id: 'notification-2',
    patientId: 'patient-1',
    appointmentId: 'fallback-3',
    type: 'recordatorio',
    title: 'Recordatorio de cita',
    message:
      'Maria, te esperamos el jueves a las 14:15 para tu control de Ortodoncia. Revisa la hora estimada en la app.',
    status: 'leida',
    scheduledFor: '2026-07-02T14:15:00.000Z',
    sentAt: '2026-07-01T19:00:00.000Z',
    readAt: '2026-07-01T19:03:00.000Z',
    createdAt: '2026-07-01T19:00:00.000Z',
    patient: fallbackAppointments[0].patient,
    appointment: fallbackAppointments[2],
  },
]

function formatDateTime(value: string | null) {
  if (!value) return '--'

  return new Intl.DateTimeFormat('es-CL', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(new Date(value))
}

function formatTime(value: string | null) {
  if (!value) return '--:--'

  return new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(new Date(value))
}

function getAppointmentEta(appointment: Appointment) {
  return appointment.estimatedStartAt ?? appointment.scheduledStartAt
}

function getDelayMinutes(appointment: Appointment) {
  const scheduled = new Date(appointment.scheduledStartAt).getTime()
  const estimated = new Date(getAppointmentEta(appointment)).getTime()
  return Math.round((estimated - scheduled) / 60000)
}

function getStatusLabel(status: string) {
  return status.replaceAll('_', ' ')
}

function getStatusTone(delayMinutes: number) {
  if (delayMinutes > 0) return styles.delayLate
  if (delayMinutes < 0) return styles.delayEarly
  return styles.delayNeutral
}

function getNotificationTone(type: string) {
  switch (type) {
    case 'retraso':
      return styles.notificationLate
    case 'adelanto':
      return styles.notificationEarly
    case 'cancelacion':
      return styles.notificationCritical
    default:
      return styles.notificationNeutral
  }
}

function derivePrimaryPatient(appointments: Appointment[]) {
  return (
    appointments.find(
      (appointment) =>
        appointment.patient.documentNumber === DEMO_PATIENT_DOCUMENT,
    )?.patient ??
    appointments[0]?.patient ??
    null
  )
}

function reportDebug(
  hypothesisId: 'A' | 'B' | 'C' | 'D' | 'E',
  location: string,
  msg: string,
  data: Record<string, unknown>,
) {
  fetch(DEBUG_SERVER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: DEBUG_SESSION_ID,
      runId: 'pre-fix',
      hypothesisId,
      location,
      msg: `[DEBUG] ${msg}`,
      data,
      ts: Date.now(),
    }),
  }).catch(() => {})
}

async function getNotificationsModule() {
  if (IS_EXPO_GO) {
    reportDebug(
      'C',
      'App.tsx:getNotificationsModule:expo-go',
      'Se omite expo-notifications porque la app corre en Expo Go',
      {
        executionEnvironment: Constants.executionEnvironment ?? null,
        appOwnership: Constants.appOwnership ?? null,
      },
    )

    return null
  }

  if (!notificationsModulePromise) {
    notificationsModulePromise = import('expo-notifications')
      .then((module) => {
        module.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
        })

        return module
      })
      .catch((error) => {
        reportDebug(
          'C',
          'App.tsx:getNotificationsModule',
          'expo-notifications no disponible en este entorno',
          {
            platform: Platform.OS,
            error: error instanceof Error ? error.message : 'unknown',
          },
        )

        return null
      })
  }

  return notificationsModulePromise
}

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>(fallbackAppointments)
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(fallbackNotifications)
  const [popupNotification, setPopupNotification] = useState<NotificationItem | null>(null)
  const primedNotificationsRef = useRef(false)
  const announcedNotificationIdsRef = useRef<Set<string>>(new Set())

  const activePatient = useMemo(() => derivePrimaryPatient(appointments), [appointments])

  const patientAppointments = useMemo(() => {
    if (!activePatient) return []

    return appointments
      .filter((appointment) => appointment.patient.id === activePatient.id)
      .sort((left, right) => left.scheduledStartAt.localeCompare(right.scheduledStartAt))
  }, [activePatient, appointments])

  const nextAppointment = useMemo(() => {
    return (
      patientAppointments.find((appointment) => appointment.status !== 'cancelada') ??
      patientAppointments[0] ??
      null
    )
  }, [patientAppointments])

  const pendingNotifications = useMemo(() => {
    if (!activePatient) return []

    return notifications.filter((item) => item.patientId === activePatient.id)
  }, [activePatient, notifications])

  async function sendLocalNotification(item: NotificationItem) {
    setPopupNotification(item)

    const Notifications = await getNotificationsModule()

    if (!Notifications) {
      // #region debug-point C:send-local-notification-expo-go-fallback
      reportDebug(
        'C',
        'App.tsx:sendLocalNotification:expo-go-fallback',
        'Se usa popup interno porque expo-notifications no esta disponible',
        {
          notificationId: item.id,
          title: item.title,
        },
      )
      // #endregion
      return
    }

    // #region debug-point C:send-local-notification-entry
    reportDebug('C', 'App.tsx:sendLocalNotification:entry', 'Intentando disparar notificacion local', {
      platform: Platform.OS,
      notificationId: item.id,
      patientId: item.patientId,
      type: item.type,
    })
    // #endregion
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('smartdent-alerts', {
        name: 'Alertas SmartDent',
        importance: Notifications.AndroidImportance.HIGH,
      })
    }

    const permissions = await Notifications.getPermissionsAsync()
    let status = permissions.status

    if (status !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync()
      status = requested.status
    }

    // #region debug-point C:send-local-notification-permissions
    reportDebug('C', 'App.tsx:sendLocalNotification:permissions', 'Estado de permisos de notificaciones', {
      notificationId: item.id,
      permissionStatus: status,
    })
    // #endregion

    if (status !== 'granted') {
      // #region debug-point C:send-local-notification-blocked
      reportDebug('C', 'App.tsx:sendLocalNotification:blocked', 'Notificacion local cancelada por permisos', {
        notificationId: item.id,
        permissionStatus: status,
      })
      // #endregion
      return
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: item.title,
        body: item.message,
        sound: false,
        data: {
          notificationId: item.id,
          appointmentId: item.appointmentId,
          patientId: item.patientId,
        },
      },
      trigger: null,
    })

    // #region debug-point D:send-local-notification-scheduled
    reportDebug('D', 'App.tsx:sendLocalNotification:scheduled', 'Notificacion local agendada', {
      notificationId: item.id,
      title: item.title,
    })
    // #endregion
  }

  async function loadNotifications(patientId: string, announceNew: boolean) {
    try {
      // #region debug-point E:load-notifications-entry
      reportDebug('E', 'App.tsx:loadNotifications:entry', 'Consultando notificaciones del paciente', {
        patientId,
        announceNew,
        apiBaseUrl: DEFAULT_API_BASE_URL,
      })
      // #endregion
      const response = await fetch(
        `${DEFAULT_API_BASE_URL}/notifications?patientId=${encodeURIComponent(patientId)}`,
      )

      if (!response.ok) {
        throw new Error(`Error ${response.status} al consultar notificaciones`)
      }

      const data = (await response.json()) as NotificationItem[]
      const source = data.length > 0 ? data : fallbackNotifications

      // #region debug-point A:load-notifications-response
      reportDebug('A', 'App.tsx:loadNotifications:response', 'Respuesta de notificaciones recibida', {
        patientId,
        responseOk: response.ok,
        responseCount: data.length,
        sourceCount: source.length,
        usingFallback: data.length === 0,
      })
      // #endregion

      setNotifications(source)

      if (!primedNotificationsRef.current) {
        announcedNotificationIdsRef.current = new Set(source.map((item) => item.id))
        primedNotificationsRef.current = true

        // #region debug-point B:load-notifications-primed
        reportDebug('B', 'App.tsx:loadNotifications:primed', 'Priming inicial de notificaciones completado', {
          patientId,
          primedCount: source.length,
          knownIds: source.map((item) => item.id),
        })
        // #endregion
        return
      }

      if (!announceNew) {
        // #region debug-point B:load-notifications-announce-disabled
        reportDebug('B', 'App.tsx:loadNotifications:announce-disabled', 'Consulta sin anuncio de nuevas notificaciones', {
          patientId,
          sourceCount: source.length,
        })
        // #endregion
        return
      }

      const newItems = source.filter(
        (item) =>
          item.status !== 'leida' &&
          !announcedNotificationIdsRef.current.has(item.id),
      )

      // #region debug-point B:load-notifications-new-items
      reportDebug('B', 'App.tsx:loadNotifications:new-items', 'Resultado de deteccion de nuevas notificaciones', {
        patientId,
        sourceCount: source.length,
        newCount: newItems.length,
        newIds: newItems.map((item) => item.id),
        knownIds: Array.from(announcedNotificationIdsRef.current),
      })
      // #endregion

      for (const item of newItems) {
        announcedNotificationIdsRef.current.add(item.id)
        await sendLocalNotification(item)
      }
    } catch (error) {
      // #region debug-point A:load-notifications-error
      reportDebug('A', 'App.tsx:loadNotifications:error', 'Fallo al consultar notificaciones; se usan datos fallback', {
        patientId,
        error: error instanceof Error ? error.message : 'unknown',
      })
      // #endregion
      setNotifications(fallbackNotifications)

      if (!primedNotificationsRef.current) {
        announcedNotificationIdsRef.current = new Set(
          fallbackNotifications.map((item) => item.id),
        )
        primedNotificationsRef.current = true
      }
    }
  }

  async function loadPatientExperience() {
    try {
      const response = await fetch(`${DEFAULT_API_BASE_URL}/appointments`)

      if (!response.ok) {
        throw new Error(`Error ${response.status} al consultar citas`)
      }

      const data = (await response.json()) as Appointment[]
      const source = data.length > 0 ? data : fallbackAppointments
      setAppointments(source)

      const patient = derivePrimaryPatient(source)

      // #region debug-point A:load-patient-experience-success
      reportDebug('A', 'App.tsx:loadPatientExperience:success', 'Citas cargadas para experiencia del paciente', {
        responseCount: data.length,
        sourceCount: source.length,
        usingFallback: data.length === 0,
        derivedPatientId: patient?.id ?? null,
        derivedPatientDocument: patient?.documentNumber ?? null,
      })
      // #endregion

      if (patient) {
        await loadNotifications(patient.id, false)
      }
    } catch (error) {
      // #region debug-point A:load-patient-experience-error
      reportDebug('A', 'App.tsx:loadPatientExperience:error', 'Fallo al consultar citas; se usan datos fallback', {
        error: error instanceof Error ? error.message : 'unknown',
      })
      // #endregion
      setAppointments(fallbackAppointments)
      await loadNotifications(fallbackAppointments[0].patient.id, false)
    }
  }

  useEffect(() => {
    void loadPatientExperience()
  }, [])

  useEffect(() => {
    if (!activePatient?.id) {
      return
    }

    // #region debug-point E:active-patient-id
    reportDebug('E', 'App.tsx:activePatient', 'Paciente activo listo para polling', {
      patientId: activePatient.id,
      documentNumber: activePatient.documentNumber ?? null,
    })
    // #endregion

    const intervalId = setInterval(() => {
      void loadNotifications(activePatient.id, true)
    }, 8000)

    return () => clearInterval(intervalId)
  }, [activePatient?.id])

  useEffect(() => {
    let receivedSubscription: { remove: () => void } | null = null
    let responseSubscription: { remove: () => void } | null = null

    void getNotificationsModule().then((Notifications) => {
      if (!Notifications) {
        return
      }

      receivedSubscription = Notifications.addNotificationReceivedListener((event) => {
        // #region debug-point D:notification-received-listener
        reportDebug('D', 'App.tsx:notificationReceivedListener', 'Expo reporta notificacion recibida en la app', {
          identifier: event.request.identifier,
          title: event.request.content.title ?? null,
        })
        // #endregion
      })

      responseSubscription = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          // #region debug-point D:notification-response-listener
          reportDebug('D', 'App.tsx:notificationResponseListener', 'Usuario interactuo con la notificacion', {
            identifier: response.notification.request.identifier,
            title: response.notification.request.content.title ?? null,
          })
          // #endregion
        },
      )
    })

    return () => {
      receivedSubscription?.remove()
      responseSubscription?.remove()
    }
  }, [])

  return (
    <View style={styles.safeArea}>
      <StatusBar style="dark" />
      <Modal
        visible={Boolean(popupNotification)}
        transparent
        animationType="fade"
        onRequestClose={() => setPopupNotification(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalEyebrow}>Nueva notificacion</Text>
            <Text style={styles.modalTitle}>
              {popupNotification?.title ?? 'Mensaje del paciente'}
            </Text>
            <Text style={styles.modalCopy}>
              {popupNotification?.message ?? 'Tienes una actualizacion en tu agenda.'}
            </Text>
            <Pressable
              style={styles.modalButton}
              onPress={() => setPopupNotification(null)}
            >
              <Text style={styles.modalButtonText}>Entendido</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <Image source={brandLogo} style={styles.brandLogo} resizeMode="contain" />
          <Text style={styles.eyebrow}>Portal paciente</Text>
          <Text style={styles.heroTitle}>Mi agenda y mis notificaciones</Text>
          <Text style={styles.heroCopy}>
            Esta app muestra solo la informacion del paciente: su proxima cita,
            la hora estimada y los mensajes que recepcion envia desde la web.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Mi perfil</Text>
          {activePatient ? (
            <>
              <Text style={styles.profileName}>
                {activePatient.firstName} {activePatient.lastName}
              </Text>
              <Text style={styles.profileMeta}>
                Documento: {activePatient.documentNumber ?? 'No informado'}
              </Text>
              <Text style={styles.profileMeta}>
                Correo: {activePatient.email ?? 'No informado'}
              </Text>
              <Text style={styles.profileMeta}>
                Telefono: {activePatient.phone ?? 'No informado'}
              </Text>
            </>
          ) : (
            <Text style={styles.emptyText}>No fue posible identificar al paciente.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Proxima cita</Text>
          {nextAppointment ? (
            <>
              <Text style={styles.appointmentTitle}>{nextAppointment.procedure.name}</Text>
              <Text style={styles.sectionCopy}>
                Con {nextAppointment.dentist.firstName} {nextAppointment.dentist.lastName}
              </Text>
              <View style={styles.metricRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>Programada</Text>
                  <Text style={styles.metricValue}>
                    {formatDateTime(nextAppointment.scheduledStartAt)}
                  </Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>ETA</Text>
                  <Text style={styles.metricValue}>
                    {formatDateTime(getAppointmentEta(nextAppointment))}
                  </Text>
                </View>
              </View>
              <View style={styles.statusRow}>
                <Text style={styles.statusText}>
                  Estado: {getStatusLabel(nextAppointment.status)}
                </Text>
                <Text style={[styles.delayPill, getStatusTone(getDelayMinutes(nextAppointment))]}>
                  {getDelayMinutes(nextAppointment) > 0
                    ? `+${getDelayMinutes(nextAppointment)} min`
                    : getDelayMinutes(nextAppointment) < 0
                      ? `${getDelayMinutes(nextAppointment)} min`
                      : 'sin cambios'}
                </Text>
              </View>
              <Text style={styles.justificationText}>
                {nextAppointment.predictions[0]?.inputSnapshot?.justification ??
                  'Sin ajuste predictivo relevante para esta cita.'}
              </Text>
            </>
          ) : (
            <Text style={styles.emptyText}>No hay citas disponibles para el paciente.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Mis notificaciones</Text>
          <Text style={styles.sectionCopy}>
            Recepcion envia estos mensajes desde la web y la app los refleja aqui.
          </Text>
          {pendingNotifications.length === 0 ? (
            <Text style={styles.emptyText}>No hay mensajes para este paciente.</Text>
          ) : (
            pendingNotifications.map((item) => (
              <View
                key={item.id}
                style={[styles.notificationCard, getNotificationTone(item.type)]}
              >
                <Text style={styles.notificationTitle}>{item.title}</Text>
                <Text style={styles.notificationCopy}>{item.message}</Text>
                <Text style={styles.notificationMeta}>
                  {item.sentAt ? formatDateTime(item.sentAt) : formatDateTime(item.createdAt)} ·{' '}
                  {item.status}
                </Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Mis citas</Text>
          {patientAppointments.length === 0 ? (
            <Text style={styles.emptyText}>No hay citas registradas para este paciente.</Text>
          ) : (
            patientAppointments.map((appointment) => {
              const delayMinutes = getDelayMinutes(appointment)

              return (
                <View key={appointment.id} style={styles.listItem}>
                  <View style={styles.listItemHeader}>
                    <Text style={styles.listTitle}>{appointment.procedure.name}</Text>
                    <Text style={[styles.delayPill, getStatusTone(delayMinutes)]}>
                      {delayMinutes > 0
                        ? `+${delayMinutes} min`
                        : delayMinutes < 0
                          ? `${delayMinutes} min`
                          : 'sin cambios'}
                    </Text>
                  </View>
                  <Text style={styles.listMeta}>
                    {formatDateTime(appointment.scheduledStartAt)} | ETA {formatTime(getAppointmentEta(appointment))}
                  </Text>
                  <Text style={styles.listMeta}>
                    {appointment.dentist.firstName} {appointment.dentist.lastName} -{' '}
                    {appointment.dentist.specialty ?? 'Odontologia general'}
                  </Text>
                  <Text style={styles.listReason}>
                    {appointment.predictions[0]?.inputSnapshot?.justification ??
                      'El sistema no registra un motivo adicional para esta cita.'}
                  </Text>
                </View>
              )
            })
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BRAND_BACKGROUND,
  },
  content: {
    padding: 20,
    gap: 16,
    backgroundColor: BRAND_BACKGROUND,
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: BRAND_BACKGROUND,
  },
  brandLogo: {
    width: '100%',
    height: 72,
    alignSelf: 'center',
  },
  eyebrow: {
    marginTop: 12,
    color: '#0f766e',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroTitle: {
    marginTop: 10,
    color: '#0f172a',
    fontSize: 28,
    fontWeight: '800',
  },
  heroCopy: {
    marginTop: 10,
    color: '#334155',
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    backgroundColor: '#ffffff',
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '700',
  },
  sectionCopy: {
    marginTop: 8,
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
  },
  profileName: {
    marginTop: 10,
    color: '#0f172a',
    fontSize: 24,
    fontWeight: '800',
  },
  profileMeta: {
    marginTop: 6,
    color: '#475569',
    fontSize: 14,
  },
  appointmentTitle: {
    marginTop: 10,
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '800',
  },
  metricRow: {
    marginTop: 14,
    gap: 12,
  },
  metricBox: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#f8fafc',
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metricValue: {
    marginTop: 8,
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  statusRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  statusText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  delayPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '700',
  },
  delayLate: {
    backgroundColor: '#fef3c7',
    color: '#b45309',
  },
  delayEarly: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
  },
  delayNeutral: {
    backgroundColor: '#e2e8f0',
    color: '#475569',
  },
  justificationText: {
    marginTop: 14,
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
  },
  notificationPreview: {
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#eef2ff',
  },
  notificationCard: {
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
  },
  notificationTitle: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  notificationCopy: {
    marginTop: 8,
    color: '#334155',
    fontSize: 14,
    lineHeight: 20,
  },
  notificationMeta: {
    marginTop: 10,
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notificationLate: {
    backgroundColor: '#fef3c7',
  },
  notificationEarly: {
    backgroundColor: '#dcfce7',
  },
  notificationCritical: {
    backgroundColor: '#fee2e2',
  },
  notificationNeutral: {
    backgroundColor: '#eef2ff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#ffffff',
  },
  modalEyebrow: {
    color: '#0f766e',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  modalTitle: {
    marginTop: 10,
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '800',
  },
  modalCopy: {
    marginTop: 10,
    color: '#334155',
    fontSize: 15,
    lineHeight: 22,
  },
  modalButton: {
    marginTop: 18,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#0284c7',
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    marginTop: 10,
    color: '#64748b',
    fontSize: 14,
  },
  listItem: {
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  listItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  listTitle: {
    flex: 1,
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  listMeta: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 18,
  },
  listReason: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 18,
  },
})
