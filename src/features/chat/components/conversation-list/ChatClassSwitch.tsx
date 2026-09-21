import { TeacherClassSelector, type TeacherClassFilterController, type TeacherOwnedClass } from '@/features/classes'
import { StudentClassSwitcher, type StudentClassFilter, type StudentClassSummary } from '@/features/enrollments'
import { ChatChevronIcon } from '../thread/ChatIcons'

interface TeacherSwitchProps {
  variant: 'teacher'
  subject: string
  selectedClass: TeacherOwnedClass | null
  classes: TeacherOwnedClass[]
  filter: TeacherClassFilterController
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onSelect: (classId: string) => void
}

interface StudentSwitchProps {
  variant: 'student'
  className: string
  subject: string
  selected: StudentClassSummary | null
  classes: StudentClassSummary[]
  selectedId: string
  filter: StudentClassFilter
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onSelect: (classId: string) => void
  onCycleFilter: () => void
}

type ChatClassSwitchProps = TeacherSwitchProps | StudentSwitchProps

export function ChatClassSwitch(props: ChatClassSwitchProps) {
  return (
    <div className="chat-list-head">
      {props.variant === 'teacher' ? (
        <TeacherClassSelector
          heading="Trao đổi lớp"
          subtitle={props.subject}
          selectedClass={props.selectedClass}
          classes={props.classes}
          filter={props.filter}
          variant="overlay"
          isOpen={props.isOpen}
          onOpen={props.onOpen}
          onClose={props.onClose}
          onSelect={props.onSelect}
        />
      ) : props.selected ? (
        <StudentClassSwitcher
          heading="Trao đổi lớp"
          subtitle={props.subject}
          selectedName={props.className}
          classes={props.classes}
          selected={props.selected}
          selectedId={props.selectedId}
          filter={props.filter}
          isOpen={props.isOpen}
          onOpen={props.onOpen}
          onClose={props.onClose}
          onSelect={props.onSelect}
          onCycleFilter={props.onCycleFilter}
        />
      ) : (
        <button type="button" className="chat-class-switch" onClick={props.onOpen} title="Đổi lớp">
          <h2>Trao đổi lớp <b>{props.className}</b></h2>
          <span className="chat-class-chev"><ChatChevronIcon /></span>
        </button>
      )}
    </div>
  )
}
