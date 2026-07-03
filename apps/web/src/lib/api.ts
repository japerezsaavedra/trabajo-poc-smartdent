export interface Patient {
  id: string
  firstName: string
  lastName: string
  documentType: string | null
  documentNumber: string | null
  email: string | null
  phone: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Dentist {
  id: string
  firstName: string
  lastName: string
  specialty: string | null
  licenseNumber: string | null
  email: string | null
  phone: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Procedure {
  id: string
  name: string
  description: string | null
  defaultDurationMinutes: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PredictionSnapshot {
  justification?: string
  confidence?: number
  thresholdMinutes?: number
  factors?: Array<{
    label: string
    impact: string
  }>
}

export interface Prediction {
  id: string
  predictedStartAt: string
  predictedEndAt: string
  predictedDurationMinutes: number
  delayMinutes: number
  modelVersion: string
  inputSnapshot: PredictionSnapshot | null
}

export interface Notification {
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
  appointment: (Appointment & {
    dentist: Dentist
    procedure: Procedure
  }) | null
}

export interface CreateNotificationPayload {
  patientId: string
  appointmentId?: string
  type:
    | 'confirmacion'
    | 'recordatorio'
    | 'retraso'
    | 'adelanto'
    | 'reprogramacion'
    | 'cancelacion'
  title: string
  message: string
  scheduledFor?: string
}

export interface Appointment {
  id: string
  status: string
  reason: string | null
  source: string
  scheduledStartAt: string
  scheduledEndAt: string
  estimatedStartAt: string | null
  estimatedEndAt: string | null
  patient: Patient
  dentist: Dentist
  procedure: Procedure
  predictions: Prediction[]
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3010/api'

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`)

  if (!response.ok) {
    throw new Error(`Error ${response.status} al consultar ${path}`)
  }

  return response.json() as Promise<T>
}

export function getPatients() {
  return fetchJson<Patient[]>('/patients')
}

export function getDentists() {
  return fetchJson<Dentist[]>('/dentists')
}

export function getProcedures() {
  return fetchJson<Procedure[]>('/procedures')
}

export function getAgendaByDay(date: string) {
  return fetchJson<Appointment[]>(
    `/appointments/agenda/day?date=${encodeURIComponent(date)}`,
  )
}

export function getAppointments(date?: string) {
  const query = date ? `?date=${encodeURIComponent(date)}` : ''

  return fetchJson<Appointment[]>(`/appointments${query}`)
}

export function getNotifications(patientId?: string) {
  const query = patientId ? `?patientId=${encodeURIComponent(patientId)}` : ''

  return fetchJson<Notification[]>(`/notifications${query}`)
}

export async function createNotification(payload: CreateNotificationPayload) {
  const response = await fetch(`${API_BASE_URL}/notifications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`Error ${response.status} al crear /notifications`)
  }

  return response.json() as Promise<Notification>
}

export async function markNotificationAsRead(id: string) {
  const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
    method: 'PATCH',
  })

  if (!response.ok) {
    throw new Error(`Error ${response.status} al actualizar /notifications/${id}/read`)
  }

  return response.json() as Promise<Notification>
}

export function getApiBaseUrl() {
  return API_BASE_URL
}
