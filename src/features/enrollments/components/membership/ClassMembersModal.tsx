import { useMemo, useState } from 'react'
import { Alert, Input, Modal, Spin } from 'antd'
import {
  CalendarOutlined,
  CloseOutlined,
  SearchOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { useProfileDetails } from '@/features/profile'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import { useClassMembers } from '../../hooks/useStudentMembership'
import './membership.css'

interface ClassMembersModalProps {
  classId: string | null
  open: boolean
  onClose: () => void
}

const AVATAR_PALETTES = [
  { bg: '#dbeafe', color: '#1d4ed8' }, // Blue
  { bg: '#ede9fe', color: '#6d28d9' }, // Violet
  { bg: '#dcfce7', color: '#15803d' }, // Green
  { bg: '#fef3c7', color: '#b45309' }, // Amber
  { bg: '#fce7f3', color: '#be185d' }, // Pink
  { bg: '#e0f2fe', color: '#0369a1' }, // Cyan
  { bg: '#f3e8ff', color: '#7e22ce' }, // Purple
  { bg: '#ccfbf1', color: '#0f766e' }, // Teal
]

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'HS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatJoinedDate(dateStr?: string) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}


function TeacherBookStack() {
  return (
    <svg width="72" height="56" viewBox="0 0 74 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="42" width="68" height="13" rx="3" fill="#2563EB" />
      <rect x="7" y="44.5" width="60" height="8" rx="1.5" fill="#F8FAFC" />
      <path d="M2 42C2 40 4 39 8 39H68C71 39 72 40 72 42H2Z" fill="#1D4ED8" />

      <rect x="6" y="26" width="64" height="13" rx="3" fill="#F97316" />
      <rect x="11" y="28.5" width="56" height="8" rx="1.5" fill="#FFFBEB" />
      <path d="M6 26C6 24 8 23 12 23H68C71 23 72 24 72 26H6Z" fill="#EA580C" />

      <rect x="8" y="10" width="60" height="13" rx="3" fill="#0284C7" />
      <rect x="13" y="12.5" width="52" height="8" rx="1.5" fill="#F0F9FF" />
      <path d="M8 10C8 8 10 7 14 7H66C69 7 70 8 70 10H8Z" fill="#0369A1" />

      <rect x="18" y="7" width="4" height="16" fill="#FBBF24" rx="1" />
    </svg>
  )
}

export function ClassMembersModal({ classId, open, onClose }: ClassMembersModalProps) {
  const query = useClassMembers(classId, open)
  const profile = useProfileDetails()
  const [searchQuery, setSearchQuery] = useState('')
  const [teacherImgFailed, setTeacherImgFailed] = useState(false)
  const [failedStudentImages, setFailedStudentImages] = useState<Set<string>>(new Set())

  const isCurrentTeacher = Boolean(
    profile.data?.userId && query.data?.teacher?.userId && profile.data.userId === query.data.teacher.userId
  )
  const rawTeacherAvatar = (isCurrentTeacher && profile.data?.avatarUrl)
    ? profile.data.avatarUrl
    : query.data?.teacher?.avatarUrl
  const teacherAvatarUrl = resolveAvatarUrl(rawTeacherAvatar)
  const hasTeacherPhoto = Boolean(teacherAvatarUrl) && !teacherImgFailed

  const students = query.data?.students ?? []

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students
    const q = searchQuery.trim().toLowerCase()
    return students.filter((s) => s.fullName.toLowerCase().includes(q))
  }, [students, searchQuery])

  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        centered
        width={700}
        className="class-members-modal"
        closeIcon={<CloseOutlined className="class-members-modal__close-icon" />}
        destroyOnHidden
      >
        <div className="class-members-modal__header">
          <div className="class-members-modal__title-wrap">
            <span className="class-members-modal__title-icon" aria-hidden="true">
              <TeamOutlined />
            </span>
            <h2 className="class-members-modal__title">
              <span className="class-members-modal__title-main">Thành viên lớp:</span>{' '}
              <span className="class-members-modal__title-highlight">
                {query.data?.className ?? (query.isLoading ? 'Đang tải…' : 'Lớp học')}
              </span>
            </h2>
          </div>
        </div>

        {query.isLoading && (
          <div className="student-membership-state">
            <Spin size="large" />
          </div>
        )}

        {query.isError && (
          <Alert
            type="error"
            showIcon
            message="Không thể tải thành viên lớp"
            action={
              <button
                type="button"
                className="ant-btn ant-btn-sm"
                onClick={() => void query.refetch()}
              >
                Thử lại
              </button>
            }
          />
        )}

        {query.data && (
          <>
            {/* Teacher banner card */}
            <div className="class-members-modal__teacher-card">
              <div className="class-members-modal__teacher-left">
                <div className="class-members-modal__teacher-avatar">
                  {hasTeacherPhoto ? (
                    <img
                      src={teacherAvatarUrl!}
                      alt={query.data.teacher.fullName}
                      onError={() => setTeacherImgFailed(true)}
                    />
                  ) : (
                    <div className="class-members-modal__teacher-avatar-initials">
                      {getInitials(query.data.teacher.fullName)}
                    </div>
                  )}
                </div>
                <div className="class-members-modal__teacher-info">
                  <span className="class-members-modal__teacher-badge">
                    <span role="img" aria-label="crown">👑</span> Giáo viên chủ nhiệm
                  </span>
                  <div className="class-members-modal__teacher-name">
                    {query.data.teacher.fullName}
                  </div>
                </div>
              </div>
              <div className="class-members-modal__teacher-decor">
                <TeacherBookStack />
              </div>
            </div>

            {/* Sub-header with search */}
            <div className="class-members-modal__subhead">
              <div className="class-members-modal__section-title">
                <span className="class-members-modal__section-title-icon" aria-hidden="true">
                  <TeamOutlined />
                </span>
                <span>Danh sách học sinh ({filteredStudents.length} học sinh)</span>
              </div>
              <Input
                prefix={<SearchOutlined style={{ color: '#ea580c' }} />}
                placeholder="Tìm kiếm học sinh..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                allowClear
                className="class-members-modal__search"
              />
            </div>

            {/* Students Table */}
            <div className="class-members-modal__table-container">
              <div className="class-members-modal__table-head">
                <div className="class-members-modal__col-stt">STT</div>
                <div className="class-members-modal__col-student">Học sinh</div>
                <div className="class-members-modal__col-date">Ngày tham gia</div>
              </div>

              <div className="class-members-modal__table-body">
                {filteredStudents.length === 0 ? (
                  <div className="class-members-modal__empty">
                    {searchQuery
                      ? 'Không tìm thấy học sinh phù hợp với từ khóa.'
                      : 'Lớp chưa có học sinh nào.'}
                  </div>
                ) : (
                  filteredStudents.map((student, index) => {
                    const studentKey = student.studentId || student.userId || String(index)
                    const palette = AVATAR_PALETTES[index % AVATAR_PALETTES.length]
                    const initials = getInitials(student.fullName)
                    const isCurrentStudent = Boolean(
                      profile.data?.userId && student.userId && profile.data.userId === student.userId
                    )
                    const rawAvatar = (isCurrentStudent && profile.data?.avatarUrl)
                      ? profile.data.avatarUrl
                      : student.avatarUrl
                    const avatarSrc = resolveAvatarUrl(rawAvatar)
                    const showStudentPhoto = Boolean(avatarSrc) && !failedStudentImages.has(studentKey)

                    return (
                      <div key={studentKey} className="class-members-modal__row">
                        <div className="class-members-modal__col-stt">
                          <span className="class-members-modal__stt-badge">{index + 1}</span>
                        </div>

                        <div className="class-members-modal__col-student">
                          <div className="class-members-modal__student-info">
                            <div
                              className="class-members-modal__student-avatar"
                              style={{ backgroundColor: palette.bg, color: palette.color }}
                            >
                              {showStudentPhoto ? (
                                <img
                                  src={avatarSrc!}
                                  alt={student.fullName}
                                  onError={() => {
                                    setFailedStudentImages((prev) => new Set(prev).add(studentKey))
                                  }}
                                />
                              ) : (
                                <span>{initials}</span>
                              )}
                            </div>
                            <span className="class-members-modal__student-name">
                              {student.fullName}
                            </span>
                          </div>
                        </div>

                        <div className="class-members-modal__col-date">
                          <div className="class-members-modal__date">
                            <CalendarOutlined className="class-members-modal__date-icon" />
                            <span>{formatJoinedDate(student.joinedAt)}</span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="class-members-modal__footer">
              <div className="class-members-modal__total">
                <TeamOutlined className="class-members-modal__total-icon" />
                <span>Tổng: {query.data.totalStudents ?? students.length} học sinh</span>
              </div>
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
