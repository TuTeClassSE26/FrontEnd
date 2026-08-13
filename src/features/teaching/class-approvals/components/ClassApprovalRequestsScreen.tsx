import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleFilled,
  CloseOutlined,
  DownOutlined,
  InboxOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Alert, Dropdown, Input, Pagination, Select, Spin, type MenuProps } from 'antd';
import type { JoinRequestsFlowController } from '../types/join-requests.types';
import './classApprovalRequestsScreen.css';

interface ClassApprovalRequestsScreenProps {
  flow: JoinRequestsFlowController;
}

function formatDate(isoString: string) {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch {
    return isoString;
  }
}

function avatarToneClass(initials: string): string {
  const toneMap: Record<string, string> = {
    NA: 'teacher-approvals-avatar--na',
    TL: 'teacher-approvals-avatar--tl',
    KL: 'teacher-approvals-avatar--kl',
    MH: 'teacher-approvals-avatar--mh',
    PT: 'teacher-approvals-avatar--pt',
    QD: 'teacher-approvals-avatar--qd',
    HN: 'teacher-approvals-avatar--hn',
  };
  return toneMap[initials] || '';
}

function resultSummary(page: number, pageSize: number, totalCount: number): string {
  if (totalCount <= 0) return '0 yêu cầu';
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, pageSize);
  const start = (safePage - 1) * safePageSize + 1;
  const end = Math.min(safePage * safePageSize, totalCount);
  return `Hiển thị ${start}-${end} / ${totalCount} yêu cầu`;
}

export function ClassApprovalRequestsScreen({ flow }: ClassApprovalRequestsScreenProps) {
  const menuItems: MenuProps['items'] = flow.classList.map((cls) => ({
    key: cls.id,
    label: cls.name,
    onClick: () => flow.selectClass(cls.id, cls.name),
  }));

  return (
    <main className="teacher-approvals-page" aria-label="Quản lý yêu cầu tham gia lớp học">
      {flow.messageContextHolder}
      <div className="teacher-approvals-container">
        {/* Header */}
        <header className="teacher-approvals-header">
          <div className="teacher-approvals-header-left">
            <h1 className="teacher-approvals-title">
              <span>Quản lý yêu cầu theo lớp</span>
              <Dropdown
                menu={{
                  items: menuItems,
                  selectedKeys: [flow.classId],
                }}
                trigger={['click']}
                overlayClassName="student-class-dropdown-menu"
              >
                <span className="student-page-title-class-trigger">
                  <span className="student-class-name-orange">{flow.className}</span>
                  <span className="student-title-chev-box">
                    <DownOutlined className="student-title-chev" />
                  </span>
                </span>
              </Dropdown>
            </h1>
          </div>

          <button
            type="button"
            className="teacher-approvals-back-btn"
            onClick={flow.goBack}
          >
            <ArrowLeftOutlined /> Quay lại tổng quan lớp
          </button>
        </header>

        {/* Error Alert */}
        {flow.isError && flow.errorMessage && (
          <Alert
            type="error"
            message="Không thể tải yêu cầu tham gia"
            description={flow.errorMessage}
            showIcon
            action={
              <button
                type="button"
                className="teacher-approvals-btn-approve"
                onClick={flow.handleRefetch}
              >
                Thử lại
              </button>
            }
            style={{ marginBottom: 20, borderRadius: 16 }}
          />
        )}

        {/* Card Content */}
        <section className="teacher-approvals-card">
          <div className="teacher-approvals-card-head">
            <div className="teacher-approvals-filter-group">
              <Input
                className="teacher-approvals-search-input"
                placeholder="Tìm học sinh, email..."
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                value={flow.searchTerm}
                onChange={(e) => flow.setSearchTerm(e.target.value)}
                allowClear
              />
              <div className="teacher-approvals-status-filter">
                <span className="teacher-approvals-filter-label">Trạng thái</span>
                <Select
                  className="teacher-approvals-filter-select"
                  aria-label="Trạng thái"
                  value={flow.statusFilter}
                  onChange={flow.setStatusFilter}
                  options={[
                    { value: 'all', label: 'Tất cả trạng thái' },
                    { value: 'pending', label: 'Chờ duyệt' },
                    { value: 'approved', label: 'Đã duyệt' },
                    { value: 'rejected', label: 'Đã từ chối' },
                  ]}
                />
              </div>
              <div className="teacher-approvals-sort-filter">
                <span className="teacher-approvals-filter-label">Sắp xếp</span>
                <Select
                  className="teacher-approvals-sort-select"
                  aria-label="Sắp xếp"
                  value={flow.sortOption}
                  onChange={flow.setSortOption}
                  options={[
                    { value: 'newest', label: 'Mới nhất trước' },
                    { value: 'oldest', label: 'Cũ nhất trước' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          {flow.isLoading ? (
            <div className="teacher-approvals-empty">
              <Spin size="large" />
              <p>Đang tải danh sách yêu cầu...</p>
            </div>
          ) : flow.items.length === 0 ? (
            <div className="teacher-approvals-empty">
              <InboxOutlined className="teacher-approvals-empty-icon" />
              <h3>Không có yêu cầu tham gia nào</h3>
            </div>
          ) : (
            <div className="teacher-approvals-table-wrap">
              <table className="teacher-approvals-table">
                <thead>
                  <tr>
                    <th>Học sinh</th>
                    <th>Email</th>
                    <th>Thời gian yêu cầu</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {flow.items.map((item) => {
                    const isProcessing = flow.processingStudentIds.has(item.studentId);
                    return (
                      <tr key={item.studentId}>
                        {/* Học sinh */}
                        <td>
                          <div className="teacher-approvals-student">
                            <div
                              className={`teacher-approvals-avatar ${avatarToneClass(item.initials)}`}
                            >
                              {item.avatarUrl ? (
                                <img src={item.avatarUrl} alt={item.fullName} />
                              ) : (
                                item.initials
                              )}
                            </div>
                            <span className="teacher-approvals-student-name">
                              {item.fullName}
                            </span>
                          </div>
                        </td>

                        {/* Email */}
                        <td>{item.email}</td>

                        {/* Thời gian yêu cầu */}
                        <td>{formatDate(item.requestedAt)}</td>

                        {/* Trạng thái */}
                        <td>
                          {item.status === 'Pending' ? (
                            <span className="teacher-approvals-status-badge teacher-approvals-status-badge--pending">
                              <ClockCircleOutlined /> Chờ duyệt
                            </span>
                          ) : item.status === 'Active' ? (
                            <span className="teacher-approvals-status-badge teacher-approvals-status-badge--active">
                              <CheckCircleFilled /> Đã duyệt
                            </span>
                          ) : (
                            <span className="teacher-approvals-status-badge teacher-approvals-status-badge--rejected">
                              <CloseCircleFilled /> Đã từ chối
                            </span>
                          )}
                        </td>

                        {/* Thao tác */}
                        <td>
                          {item.status === 'Pending' ? (
                            <div className="teacher-approvals-actions">
                              <button
                                type="button"
                                className="teacher-approvals-btn-approve"
                                disabled={isProcessing}
                                onClick={() =>
                                  void flow.handleApprove(item.studentId, item.fullName)
                                }
                              >
                                {isProcessing ? <Spin size="small" /> : <CheckOutlined />} Duyệt
                              </button>
                              <button
                                type="button"
                                className="teacher-approvals-btn-reject"
                                disabled={isProcessing}
                                onClick={() =>
                                  void flow.handleReject(item.studentId, item.fullName)
                                }
                              >
                                {isProcessing ? <Spin size="small" /> : <CloseOutlined />} Từ chối
                              </button>
                            </div>
                          ) : item.actionResult ? (
                            <div className="teacher-approvals-audit">
                              <strong>
                                {item.actionResult.status === 'Active' ? 'Duyệt bởi bạn' : 'Từ chối bởi bạn'}
                              </strong>
                              <span>{formatDate(item.actionResult.updatedAt)}</span>
                            </div>
                          ) : (
                            <span style={{ color: '#94a3b8', fontSize: 13 }}>
                              <UserOutlined /> Đã xử lý
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="teacher-approvals-list-footer">
            <span className="teacher-approvals-result-summary">
              {resultSummary(flow.page, flow.pageSize, flow.totalCount)}
            </span>
            {flow.totalCount > flow.pageSize && (
              <Pagination
                current={flow.page}
                pageSize={flow.pageSize}
                total={flow.totalCount}
                onChange={flow.setPage}
                showSizeChanger={false}
              />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
