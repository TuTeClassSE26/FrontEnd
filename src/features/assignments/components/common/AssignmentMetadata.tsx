interface AssignmentMetadataProps {
  className: string
  subjectName: string
  gradeLevel: string
  questionCount: number
  totalScore: number
}

export function AssignmentMetadata(props: AssignmentMetadataProps) {
  return (
    <dl className="teacher-assignment-workflow__metadata">
      <div><dt>Lớp</dt><dd>{props.className}</dd></div>
      <div><dt>Môn học</dt><dd>{props.subjectName}</dd></div>
      <div><dt>Khối</dt><dd>{props.gradeLevel}</dd></div>
      <div><dt>Số câu</dt><dd>{props.questionCount}</dd></div>
      <div><dt>Tổng điểm</dt><dd>{props.totalScore}</dd></div>
    </dl>
  )
}
