import type { MockNotification, NotificationGroup, NotificationRole } from '@/features/notifications/types/notification.types'

type MockGroup = Exclude<NotificationGroup, 'attendance' | 'material'>

const titles: Record<NotificationRole, Record<MockGroup, string[]>> = {
  Teacher: {
    membership: ['Nguyễn Minh Anh muốn tham gia lớp Toán 9A', 'Đã duyệt yêu cầu của Trần Bảo Lan', 'Đã từ chối yêu cầu của Lê Hoàng Nam'],
    schedule: ['Đã đổi giờ buổi học Toán 9A', 'Đã thêm buổi ôn tập cuối tuần', 'Đã hủy buổi học Vật lý 9B'],
    assignment: ['Đã xuất bản bài Khảo sát và vẽ đồ thị hàm số', 'Đã giao bài Định luật Ohm cho lớp Vật lý 9B', 'Đã xuất bản bài Phương trình phản ứng hóa học'],
    submission: ['Nguyễn Minh Anh vừa nộp bài Hàm số', 'Có 5 bài nộp mới cần kiểm tra', 'Trần Bảo Lan đã nộp bài sau hạn'],
    result: ['Đã công bố kết quả bài Hàm số', 'Đã công bố điểm và nhận xét bài Định luật Ohm', 'Kết quả bài Phương trình phản ứng đã được công bố'],
    chat: ['Nguyễn Minh Anh đã nhắc bạn', 'Trần Bảo Lan đã nhắc bạn', 'Bạn được nhắc trong lớp Toán 9A'],
  },
  Student: {
    membership: ['Đã gửi yêu cầu tham gia lớp Toán 9A', 'Bạn đã được duyệt vào lớp Toán 9A', 'Yêu cầu vào lớp Toán nâng cao chưa được chấp nhận'],
    schedule: ['Buổi Toán 9A đổi từ 19:00 sang 20:00', 'Bạn có buổi ôn tập bổ sung cuối tuần', 'Buổi học Vật lý 9B đã bị hủy'],
    assignment: ['Bài tập mới: Khảo sát và vẽ đồ thị hàm số', 'Bài tập mới: Vận dụng định luật Ohm trong mạch điện nối tiếp và song song', 'Bài tập mới: Phương trình phản ứng hóa học'],
    submission: ['Bạn đã nộp bài Hàm số thành công', 'Bài Định luật Ohm đã được nộp đúng hạn', 'Bài Phương trình phản ứng được ghi nhận nộp muộn'],
    result: ['Bài Hàm số của bạn đã có kết quả', 'Bạn có điểm và nhận xét bài Định luật Ohm', 'Kết quả bài Phương trình phản ứng đã sẵn sàng'],
    chat: ['Cô Lan đã nhắc bạn', 'Bạn được nhắc trong lớp Toán 9A', 'Minh đã nhắc tất cả trong lớp'],
  },
}
const details: Record<MockGroup, string[]> = {
  membership: ['Yêu cầu đã được ghi nhận trong lớp Toán 9A.', 'Trạng thái thành viên đã được cập nhật.', 'Bạn có thể xem lại thông tin yêu cầu trong bản mô phỏng này.'],
  schedule: ['Giờ bắt đầu mới là 20:00, thời lượng 90 phút.', 'Buổi ôn tập bổ sung diễn ra lúc 19:00 thứ Bảy tại phòng A2.', 'Buổi học đã hủy. Lịch thay thế sẽ được thông báo sau.'],
  assignment: ['Bài Khảo sát hàm số gồm trắc nghiệm và tự luận, tổng 10 điểm.', 'Bài Định luật Ohm có thời lượng 45 phút, tổng 10 điểm.', 'Bài Phương trình phản ứng hóa học có thời lượng 60 phút.'],
  submission: ['Bài làm đã được ghi nhận đầy đủ và đang chờ kiểm tra.', 'Các bài làm được ghi nhận trước hạn nộp.', 'Bài làm được ghi nhận sau hạn nộp 15 phút.'],
  result: ['Điểm mẫu: 8,5/10. Nhận xét: Trình bày rõ ràng, cần kiểm tra điều kiện xác định.', 'Điểm mẫu: 9/10. Nhận xét: Vận dụng công thức tốt, chú ý đơn vị.', 'Điểm mẫu: 8/10. Nhận xét: Cần kiểm tra hệ số phản ứng.'],
  chat: ['Bạn được nhắc trong tin nhắn lớp Toán 9A.', 'Mở thông báo để tới đúng đoạn hội thoại được nhắc.', 'Tin nhắc tất cả thành viên trong lớp.'],
}
export function createMockNotifications(role: NotificationRole, now = Date.now()): MockNotification[] {
  return (Object.keys(titles[role]) as MockGroup[]).flatMap((group, groupIndex) =>
    titles[role][group].map((title, index) => {
      const order = index * 5 + groupIndex
      const createdAt = new Date(now - (order < 5 ? (order + 1) * 600_000 : (order - 4) * 86_400_000)).toISOString()
      return { id: role + '-' + group + '-' + index, role, group, title,
        summary: details[group][index], content: details[group][index] + '\n\nĐây là thông báo mẫu để kiểm tra giao diện, không cập nhật lớp học hoặc bài làm thực tế.',
        relatedName: group === 'membership' || group === 'schedule' || group === 'chat' ? 'Toán 9A / Vật lý 9B' : ['Khảo sát hàm số', 'Định luật Ohm', 'Phương trình phản ứng'][index],
        createdAt, readAt: order % 3 === 0 ? createdAt : null,
        classId: group === 'chat' ? 'class-demo' : null,
        conversationId: group === 'chat' ? 'conv-demo' : null,
        relatedEntityId: group === 'chat' ? `msg-demo-${index}` : null,
        relatedEntityType: group === 'chat' ? 'ChatMessage' : null,
      }
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

