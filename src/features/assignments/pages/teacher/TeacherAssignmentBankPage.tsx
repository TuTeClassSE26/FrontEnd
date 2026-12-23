import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MaterialRepositoryContainer } from '../../components/teacher/bank/MaterialRepositoryContainer'
import { MaterialLibrary } from '@/features/materials/MaterialLibrary'
import '../../assignment-bank.css'

export default function TeacherMaterialRepositoryPage() {
  // Coming from "Từ ngân hàng đề" (a session or the assignment list of a class): go straight to the assignments of the bank.
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'materials' | 'assignments'>(params.get('sessionId') || params.get('classId') ? 'assignments' : 'materials')
  return tab === 'materials'
    ? <MaterialLibrary activeTab={tab} onTabChange={setTab} />
    : <MaterialRepositoryContainer activeTab={tab} onTabChange={setTab} />
}

