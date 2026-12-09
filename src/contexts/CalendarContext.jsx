import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { supabase } from '../services/supabaseClient'
import { readableError } from '../services/errors'
import {
  createEvent as createEventService,
  deleteEvent as deleteEventService,
  listEvents,
  updateEvent as updateEventService,
} from '../services/eventService'
import {
  addEventAttendee,
  attendanceKey,
  listEventAttendees,
  removeEventAttendee,
} from '../services/attendanceService'
import {
  deleteAvailability,
  listAvailabilities,
  upsertAvailability as upsertAvailabilityService,
} from '../services/availabilityService'
import { normalizeAvailabilityNote } from '../utils/validation'
import { listProfiles, updateProfileColor } from '../services/profileService'
import {
  groupAvailabilitiesByDate,
  groupEventsByDate,
} from '../utils/date'

const CalendarContext = createContext(null)

function upsertById(list, row) {
  const index = list.findIndex((item) => item.id === row.id)
  if (index === -1) return [...list, row]
  const next = list.slice()
  next[index] = { ...list[index], ...row }
  return next
}

function upsertAvailability(list, row) {
  const withoutConflicts = list.filter(
    (item) =>
      item.id !== row.id &&
      !(item.user_id === row.user_id && item.available_date === row.available_date),
  )
  return [...withoutConflicts, row]
}

function upsertAttendance(list, row) {
  const key = attendanceKey(row)
  return [...list.filter((item) => attendanceKey(item) !== key), row]
}

export function CalendarProvider({ children }) {
  const { session, profile: authProfile } = useAuth()
  const toast = useToast()
  const userId = session?.user?.id ?? null

  const [profiles, setProfiles] = useState([])
  const [events, setEvents] = useState([])
  const [availabilities, setAvailabilities] = useState([])
  const [attendees, setAttendees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [realtimeStatus, setRealtimeStatus] = useState('connecting')

  const availabilitiesRef = useRef([])
  const availabilityQueueRef = useRef(new Map())
  const attendeesRef = useRef([])
  const attendanceQueueRef = useRef(new Map())

  useEffect(() => {
    availabilitiesRef.current = availabilities
  }, [availabilities])

  useEffect(() => {
    attendeesRef.current = attendees
  }, [attendees])

  useEffect(() => {
    if (!userId || !supabase) {
      setProfiles([])
      setEvents([])
      setAvailabilities([])
      setAttendees([])
      setLoading(false)
      setRealtimeStatus('idle')
      return undefined
    }

    let active = true
    setLoading(true)
    setError(null)
    setRealtimeStatus('connecting')

    const applyProfiles = (payload) => {
      if (!active) return
      const row = payload.new
      if (payload.eventType === 'DELETE') {
        const removedId = payload.old?.id
        if (!removedId) return
        setProfiles((current) => current.filter((item) => item.id !== removedId))
        setEvents((current) => current.filter((item) => item.user_id !== removedId))
        setAvailabilities((current) => current.filter((item) => item.user_id !== removedId))
        setAttendees((current) => current.filter((item) => item.user_id !== removedId))
        return
      }
      if (!row?.id) return
      setProfiles((current) => upsertById(current, row))
    }

    const applyEvents = (payload) => {
      if (!active) return
      if (payload.eventType === 'DELETE') {
        const removedId = payload.old?.id
        if (removedId) setEvents((current) => current.filter((item) => item.id !== removedId))
        return
      }
      if (payload.new?.id) setEvents((current) => upsertById(current, payload.new))
    }

    const applyAvailability = (payload) => {
      if (!active) return
      if (payload.eventType === 'DELETE') {
        const removedId = payload.old?.id
        if (removedId) setAvailabilities((current) => current.filter((item) => item.id !== removedId))
        return
      }
      if (payload.new?.id) setAvailabilities((current) => upsertAvailability(current, payload.new))
    }

    const applyAttendance = (payload) => {
      if (!active) return
      if (payload.eventType === 'DELETE') {
        const removed = payload.old
        if (!removed?.event_id || !removed?.user_id) return
        const key = attendanceKey(removed)
        setAttendees((current) => current.filter((item) => attendanceKey(item) !== key))
        return
      }
      if (payload.new?.event_id && payload.new?.user_id) {
        setAttendees((current) => upsertAttendance(current, payload.new))
      }
    }

    const channel = supabase
      .channel(`juntada:calendar:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, applyProfiles)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, applyEvents)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'availabilities' },
        applyAvailability,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_attendees' },
        applyAttendance,
      )
      .subscribe((status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') setRealtimeStatus('connected')
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setRealtimeStatus('error')
        else if (status === 'CLOSED') setRealtimeStatus('closed')
      })

    const load = async ({ silent = false } = {}) => {
      if (!silent) setLoading(true)
      try {
        const [nextProfiles, nextEvents, nextAvailabilities, nextAttendees] = await Promise.all([
          listProfiles(),
          listEvents(),
          listAvailabilities(),
          listEventAttendees(),
        ])
        if (!active) return
        setProfiles(nextProfiles)
        setEvents(nextEvents)
        setAvailabilities(nextAvailabilities)
        setAttendees(nextAttendees)
        setError(null)
      } catch (cause) {
        if (!active) return
        if (!silent) {
          setError({
            message: readableError(cause, 'No pudimos cargar el calendario.'),
            code: cause?.code ?? 'calendar_error',
          })
        }
      } finally {
        if (active && !silent) setLoading(false)
      }
    }

    load()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') load({ silent: true })
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleVisibility)
      supabase.removeChannel(channel)
    }
  }, [userId, reloadToken])

  const reload = useCallback(() => setReloadToken((value) => value + 1), [])

  const me = useMemo(
    () => profiles.find((item) => item.id === userId) ?? authProfile ?? null,
    [profiles, userId, authProfile],
  )

  const profileById = useMemo(
    () => new Map(profiles.map((item) => [item.id, item])),
    [profiles],
  )

  const eventsByDate = useMemo(() => groupEventsByDate(events), [events])
  const availabilitiesByDate = useMemo(
    () => groupAvailabilitiesByDate(availabilities),
    [availabilities],
  )
  const myAvailabilityByDate = useMemo(() => {
    const map = new Map()
    for (const item of availabilities) {
      if (item.user_id === userId) map.set(item.available_date, item)
    }
    return map
  }, [availabilities, userId])

  const myAvailabilitySet = useMemo(
    () => new Set(myAvailabilityByDate.keys()),
    [myAvailabilityByDate],
  )

  const attendeesByEvent = useMemo(() => {
    const map = new Map()
    for (const item of attendees) {
      const list = map.get(item.event_id)
      if (list) list.push(item)
      else map.set(item.event_id, [item])
    }
    return map
  }, [attendees])

  const myAttendanceSet = useMemo(
    () => new Set(attendees.filter((item) => item.user_id === userId).map((item) => item.event_id)),
    [attendees, userId],
  )

  const toggleAttendance = useCallback(
    (eventId) => {
      if (!userId) return Promise.resolve(null)

      const key = `${eventId}:${userId}`
      const existing = attendeesRef.current.find((item) => attendanceKey(item) === key) ?? null
      const optimistic = {
        event_id: eventId,
        user_id: userId,
        created_at: existing?.created_at ?? new Date().toISOString(),
      }

      setAttendees((current) =>
        existing
          ? current.filter((item) => attendanceKey(item) !== key)
          : upsertAttendance(current, optimistic),
      )

      const previous = attendanceQueueRef.current.get(eventId) ?? Promise.resolve()
      const chained = previous
        .catch(() => {})
        .then(async () => {
          try {
            if (existing) await removeEventAttendee(eventId, userId)
            else await addEventAttendee(eventId, userId)
            return !existing
          } catch (cause) {
            setAttendees((current) =>
              existing
                ? upsertAttendance(current, existing)
                : current.filter((item) => attendanceKey(item) !== key),
            )
            toast.error(readableError(cause, 'No pudimos guardar tu asistencia.'))
            throw cause
          }
        })

      attendanceQueueRef.current.set(eventId, chained)
      return chained
    },
    [userId, toast],
  )

  const createEvent = useCallback(
    async (payload) => {
      if (!userId) throw new Error('Sesión no disponible.')
      const row = await createEventService(userId, payload)
      setEvents((current) => upsertById(current, row))
      // Quien crea el evento ya asiste; el trigger de la base lo garantiza y
      // acá lo reflejamos al instante (por si Realtime tarda o está caído).
      setAttendees((current) =>
        upsertAttendance(current, {
          event_id: row.id,
          user_id: row.user_id ?? userId,
          created_at: row.created_at ?? new Date().toISOString(),
        }),
      )
      return row
    },
    [userId],
  )

  const updateEvent = useCallback(async (eventId, payload) => {
    const row = await updateEventService(eventId, payload)
    setEvents((current) => upsertById(current, row))
    return row
  }, [])

  const deleteEvent = useCallback(async (eventId) => {
    await deleteEventService(eventId)
    setEvents((current) => current.filter((item) => item.id !== eventId))
    setAttendees((current) => current.filter((item) => item.event_id !== eventId))
  }, [])

  const runAvailabilityTask = useCallback((availableDate, task) => {
    const previous = availabilityQueueRef.current.get(availableDate) ?? Promise.resolve()
    const chained = previous.catch(() => {}).then(task)
    availabilityQueueRef.current.set(availableDate, chained)
    return chained
  }, [])

  /**
   * Actualiza la disponibilidad propia de una fecha.
   * `patch` acepta { lunch, dinner, note }; lo omitido conserva el valor actual.
   * Si quedan ambas franjas apagadas, la fila se elimina.
   */
  const updateMyAvailability = useCallback(
    (availableDate, patch = {}) => {
      if (!userId) return Promise.resolve(null)

      const previous =
        availabilitiesRef.current.find(
          (item) => item.user_id === userId && item.available_date === availableDate,
        ) ?? null

      const next = {
        lunch: patch.lunch ?? previous?.available_lunch ?? false,
        dinner: patch.dinner ?? previous?.available_dinner ?? false,
        note:
          patch.note !== undefined
            ? normalizeAvailabilityNote(patch.note) || null
            : (previous?.note ?? null),
      }

      const shouldRemove = !next.lunch && !next.dinner
      if (shouldRemove && !previous) return Promise.resolve(null)

      const optimistic = {
        ...(previous ?? {
          id: `temp-${userId}-${availableDate}`,
          user_id: userId,
          available_date: availableDate,
          created_at: new Date().toISOString(),
        }),
        available_lunch: next.lunch,
        available_dinner: next.dinner,
        note: next.note,
      }

      setAvailabilities((current) =>
        shouldRemove
          ? current.filter(
              (item) =>
                !(item.user_id === userId && item.available_date === availableDate),
            )
          : upsertAvailability(current, optimistic),
      )

      return runAvailabilityTask(availableDate, async () => {
        try {
          if (shouldRemove) {
            if (previous && !String(previous.id).startsWith('temp-')) {
              await deleteAvailability(previous.id)
            }
            return null
          }

          const row = await upsertAvailabilityService(userId, availableDate, next)
          setAvailabilities((current) => upsertAvailability(current, row))
          return row
        } catch (cause) {
          setAvailabilities((current) =>
            previous
              ? upsertAvailability(current, previous)
              : current.filter(
                  (item) =>
                    !(item.user_id === userId && item.available_date === availableDate),
                ),
          )
          toast.error(readableError(cause, 'No pudimos actualizar tu disponibilidad.'))
          throw cause
        }
      })
    },
    [userId, runAvailabilityTask, toast],
  )

  /**
   * Atajo de la vista mensual: marca el día en ambas franjas o lo desmarca.
   */
  const toggleAvailability = useCallback(
    (availableDate) => {
      if (!userId) return Promise.resolve(null)
      const existing = availabilitiesRef.current.find(
        (item) => item.user_id === userId && item.available_date === availableDate,
      )
      return updateMyAvailability(
        availableDate,
        existing ? { lunch: false, dinner: false } : { lunch: true, dinner: true },
      )
    },
    [userId, updateMyAvailability],
  )

  const changeMyColor = useCallback(
    async (color) => {
      if (!userId) return
      const previous = profiles.find((item) => item.id === userId)?.color ?? null
      setProfiles((current) =>
        current.map((item) => (item.id === userId ? { ...item, color } : item)),
      )
      try {
        const updated = await updateProfileColor(userId, color)
        setProfiles((current) =>
          current.map((item) => (item.id === userId ? { ...item, ...updated } : item)),
        )
      } catch (cause) {
        setProfiles((current) =>
          current.map((item) =>
            item.id === userId && item.color === color ? { ...item, color: previous } : item,
          ),
        )
        toast.error(readableError(cause, 'No pudimos guardar tu color.'))
        throw cause
      }
    },
    [userId, profiles, toast],
  )

  const value = useMemo(
    () => ({
      profiles,
      events,
      availabilities,
      attendees,
      loading,
      error,
      reload,
      realtimeStatus,
      me,
      profileById,
      eventsByDate,
      availabilitiesByDate,
      myAvailabilityByDate,
      myAvailabilitySet,
      attendeesByEvent,
      myAttendanceSet,
      createEvent,
      updateEvent,
      deleteEvent,
      toggleAvailability,
      updateMyAvailability,
      toggleAttendance,
      changeMyColor,
      isRealtime: realtimeStatus === 'connected',
    }),
    [
      profiles,
      events,
      availabilities,
      attendees,
      loading,
      error,
      reload,
      realtimeStatus,
      me,
      profileById,
      eventsByDate,
      availabilitiesByDate,
      myAvailabilityByDate,
      myAvailabilitySet,
      attendeesByEvent,
      myAttendanceSet,
      createEvent,
      updateEvent,
      deleteEvent,
      toggleAvailability,
      updateMyAvailability,
      toggleAttendance,
      changeMyColor,
    ],
  )

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>
}

export function useCalendar() {
  const context = useContext(CalendarContext)
  if (!context) throw new Error('useCalendar debe usarse dentro de CalendarProvider')
  return context
}
