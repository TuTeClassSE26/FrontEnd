import { useState } from 'react'
import { MaterialRepositoryContainer } from '../../components/teacher/bank/MaterialRepositoryContainer'
import { MaterialLibrary } from '@/features/materials/MaterialLibrary'
import '../../assignment-bank.css'

export default function TeacherMaterialRepositoryPage() {
  const [tab, setTab] = useState<'materials' | 'assignments'>('materials')
  return tab === 'materials'
    ? <MaterialLibrary activeTab={tab} onTabChange={setTab} />
    : <MaterialRepositoryContainer activeTab={tab} onTabChange={setTab} />
}

