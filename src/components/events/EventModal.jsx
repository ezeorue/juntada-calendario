import { Modal } from '../ui/Modal'
import { EventForm } from './EventForm'
import { fullDateLabel } from '../../utils/date'

export function EventModal({ event = null, initialDate, onClose, onSaved }) {
  const dateForLabel = event?.event_date ?? initialDate
  return (
    <Modal
      open
      onClose={onClose}
      title={event ? 'Editar evento' : 'Nuevo evento'}
      description={`${fullDateLabel(dateForLabel)} · todo el grupo lo ve al instante.`}
      size="md"
    >
      <EventForm
        event={event}
        initialDate={initialDate}
        onClose={onClose}
        onSaved={onSaved}
      />
    </Modal>
  )
}
