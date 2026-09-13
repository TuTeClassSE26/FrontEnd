import { useRef, useState, type DragEvent } from 'react'
import type { BankDragItem, FolderSummary, MaterialFile } from '../../types/assignmentBank.types'

const mime = 'application/x-tuteclass-bank'
export const folderDragItem = (folder: FolderSummary): BankDragItem => ({
  kind: 'folder', id: folder.folderId, parentId: folder.parentFolderId, version: folder.concurrencyToken, name: folder.name,
})
export const assignmentDragItem = (file: MaterialFile): BankDragItem => ({
  kind: 'assignment', id: file.assignmentId, parentId: file.folderId, version: file.concurrencyToken, name: file.title,
})

export function useRepositoryDragDrop(move: (item: BankDragItem, destination: string | null) => Promise<boolean>, disabled: boolean) {
  const source = useRef<BankDragItem | null>(null)
  const [dragging, setDragging] = useState<BankDragItem | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const end = () => { source.current = null; setDragging(null); setOver(null) }
  const canDrop = (id: string | null) => {
    const item = source.current ?? dragging
    return !disabled && item !== null && item.parentId !== id
      && !(item.kind === 'folder' && item.id === id)
  }
  return {
    dragging,
    sourceProps: (item: BankDragItem) => ({
      draggable: !disabled,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        if (disabled) { event.preventDefault(); return }
        event.stopPropagation()
        source.current = item
        setDragging(item)
        event.dataTransfer.effectAllowed = 'move'
        try {
          event.dataTransfer.setData('text/plain', item.id)
          event.dataTransfer.setData(mime, item.id)
        } catch {
          // fallback ignore
        }
      },
      onDragEnd: end,
    }),
    targetProps: (id: string | null) => ({
      className: `material-drop-target${canDrop(id) ? ' can-drop' : ''}${over === (id ?? 'root') ? ' is-over' : ''}`,
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (!canDrop(id)) return
        event.preventDefault()
        event.stopPropagation()
        event.dataTransfer.dropEffect = 'move'
        setOver(id ?? 'root')
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setOver(null)
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        event.preventDefault()
        event.stopPropagation()
        const item = source.current ?? dragging
        if (canDrop(id) && item) void move(item, id)
        end()
      },
    }),
  }
}

export type RepositoryDragDrop = ReturnType<typeof useRepositoryDragDrop>
