import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { logout } from '@/features/auth/api/auth.api'
import { ROUTES } from '@/shared/constants/routes'
import { stopAppHub } from '@/shared/services/realtime/appHubConnection'
import { clearChatAttachmentBlobCache } from '@/features/chat/services/chatAttachmentBlobCache'

export function useSessionControls() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      void stopAppHub()
      clearChatAttachmentBlobCache()
      queryClient.clear()
      navigate(ROUTES.landing, { replace: true })
    },
  })

  return {
    isPending: mutation.isPending,
    signOut: () => mutation.mutate(),
    navigateTo: (target: string) => navigate(target),
  }
}
