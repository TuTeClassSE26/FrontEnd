import { useState } from 'react'
import { useMaterialFolders } from '../../../hooks/bank/useMaterialFolders'
import { folderDragItem, type RepositoryDragDrop } from '../../../hooks/bank/useRepositoryDragDrop'
import type { FolderSummary, MaterialFolder } from '../../../types/assignmentBank.types'

interface Props {
  selectedId: string | null
  onSelect: (folder: FolderSummary | null) => void
  drag?: RepositoryDragDrop
}

function Branch({ folder, ...props }: Props & { folder: MaterialFolder }) {
  const [expanded, setExpanded] = useState(false)
  const query = useMaterialFolders(folder.folderId, expanded)
  return <li>
    <div {...props.drag?.targetProps(folder.folderId)}>
      <div className="material-tree-row" {...props.drag?.sourceProps(folderDragItem(folder))}>
        <button type="button" aria-label={`${expanded ? 'Thu gọn' : 'Mở rộng'} ${folder.name}`}
          aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? '−' : '+'}</button>
        <button type="button" aria-current={props.selectedId === folder.folderId ? 'location' : undefined}
          onClick={() => props.onSelect(folder)}>{folder.name}</button>
      </div>
    </div>
    {expanded && <>
      {query.isLoading && <span>Đang tải…</span>}
      {query.isError && <button type="button" onClick={() => void query.refetch()}>Thử tải lại thư mục con</button>}
      <ul>{query.data?.items.map(child => <Branch key={child.folderId} folder={child} {...props} />)}</ul>
    </>}
  </li>
}

export function RepositoryFolderTree(props: Props) {
  const query = useMaterialFolders(null)
  return <nav className="material-folder-tree" aria-label="Cây thư mục">
    <div {...props.drag?.targetProps(null)}>
      <button type="button" aria-current={!props.selectedId ? 'location' : undefined}
        onClick={() => props.onSelect(null)}>Tất cả bài tập</button>
    </div>
    {query.isLoading && <p>Đang tải thư mục…</p>}
    {query.isError && <button type="button" onClick={() => void query.refetch()}>Thử tải lại thư mục</button>}
    <ul>{query.data?.items.map(folder => <Branch key={folder.folderId} folder={folder} {...props} />)}</ul>
  </nav>
}
