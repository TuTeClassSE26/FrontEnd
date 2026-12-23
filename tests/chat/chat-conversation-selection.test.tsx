import { useLayoutEffect } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, useSearchParams } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { useClassChat } from '@/features/chat/hooks/useClassChat'
import { chatQueryKeys } from '@/features/chat/hooks/chatQueryKeys'
import type { ChatConversationDto } from '@/features/chat/types/chat.api'

vi.mock('@/features/chat/api/chat.api', () => ({
  fetchClassConversations: vi.fn(),
  fetchChatPreferences: vi.fn(),
  fetchChatMessages: vi.fn(),
  fetchChatPins: vi.fn(),
}))

function room(id: string): ChatConversationDto {
  return {
    conversationId: id, classId: 'class', kind: id === 'A' ? 'Class' : 'Direct',
    status: 'Active', accessState: 'Active', canSend: true, canRead: true,
    unreadCount: 0, lastSequence: 0, lastMessagePreview: null, lastMessageAt: null,
    peerUserId: null, peerDisplayName: id, peerAvatarUrl: null,
    peerStudentId: null, memberCount: 3,
  }
}

function Harness({ commits, viewer }: { commits: string[]; viewer: 'teacher' | 'student' }) {
  const [params, setParams] = useSearchParams()
  const { thread } = useClassChat({
    classId: 'class', className: 'Class', subject: '', viewer,
    userId: 'user', senderName: 'Teacher',
    requestedConversationId: params.get('conversationId'),
    // Deliberately matches the inline callback used by both production pages.
    onConversationChange: (id, replace) => {
      setParams(current => {
        const next = new URLSearchParams(current)
        if (id) next.set('conversationId', id)
        else next.delete('conversationId')
        return next
      }, { replace })
    },
  })
  useLayoutEffect(() => {
    const id = thread.conversationId ?? 'none'
    if (commits.at(-1) !== id) commits.push(id)
  }, [thread.conversationId, commits])
  return <>
    <output data-testid="active">{thread.conversationId}</output>
    {['A', 'B', 'C'].map(id => <button key={id} onClick={() => thread.selectConversation(id)}>{id}</button>)}
    <button onClick={() => setParams({ conversationId: 'A' })}>Navigate A</button>
  </>
}

function setup(initial = 'A', viewer: 'teacher' | 'student' = 'teacher') {
  window.history.replaceState({}, '', `/?conversationId=${initial}`)
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  client.setQueryData(chatQueryKeys.conversations('user', 'class'), ['A', 'B', 'C'].map(room))
  client.setQueryData(chatQueryKeys.preferences('user'), { soundEnabled: false, doNotDisturb: false })
  for (const id of ['A', 'B', 'C']) {
    client.setQueryData(chatQueryKeys.messages('user', id), { items: [], hasMore: false })
    client.setQueryData(chatQueryKeys.pins('user', id), { items: [] })
  }
  const commits: string[] = []
  render(<QueryClientProvider client={client}><BrowserRouter><Harness commits={commits} viewer={viewer} /></BrowserRouter></QueryClientProvider>)
  return commits
}

describe('chat selection with URL transitions', () => {
  it.each(['teacher', 'student'] as const)('switches once per click for %s without bouncing to the previous URL', async viewer => {
    const commits = setup('A', viewer)
    for (const id of ['B', 'C', 'A', 'B']) {
      commits.length = 0
      fireEvent.click(screen.getByRole('button', { name: id, exact: true }))
      await act(async () => {})
      expect(screen.getByTestId('active')).toHaveTextContent(id)
      expect(commits).toEqual([id])
    }
  })

  it('opens a deep link without first committing the default conversation', () => {
    const commits = setup('B')
    expect(commits).toEqual(['B'])
  })

  it('still follows navigation after local selection', async () => {
    const commits = setup()
    fireEvent.click(screen.getByRole('button', { name: 'B', exact: true }))
    await act(async () => {})
    commits.length = 0
    fireEvent.click(screen.getByRole('button', { name: 'Navigate A' }))
    await act(async () => {})
    expect(screen.getByTestId('active')).toHaveTextContent('A')
    expect(commits).toEqual(['A'])
  })
})
