import {
  BarChartOutlined,
  CheckSquareFilled,
  FileTextOutlined,
  LineChartOutlined,
  QuestionOutlined,
  TrophyOutlined,
  WarningFilled,
} from "@ant-design/icons";
import { Button, Tooltip } from "antd";

const CHART_TICKS = [10, 8, 6, 4, 2, 0];
const RANK_LEVELS = "Xuất sắc, Giỏi, Khá, Trung bình, Kém, dựa trên điểm trung bình các bài đã chấm trong khoảng thời gian đang xem.";

function Unavailable({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Tooltip title="Chưa có dữ liệu">
      <div className={`teacher-student-overview__unavailable ${className}`.trim()}>{children}</div>
    </Tooltip>
  );
}

export function StudentOverviewTab() {
  return (
    <div className="teacher-student-overview">
      <section className="teacher-student-overview__kpis" aria-label="Chỉ số tổng quan">
        <article className="teacher-student-overview__card">
          <h3>
            <TrophyOutlined /> Điểm trung bình
          </h3>
          <Unavailable className="teacher-student-overview__score">
            <strong>—</strong>
            <span>/ 10</span>
          </Unavailable>
        </article>
        <article className="teacher-student-overview__card">
          <h3>
            <BarChartOutlined /> Xếp loại
            <Tooltip title={RANK_LEVELS}>
              <Button
                size="small"
                shape="circle"
                className="teacher-student-overview__help"
                aria-label="Giải thích xếp loại"
                icon={<QuestionOutlined />}
              />
            </Tooltip>
          </h3>
          <Unavailable className="teacher-student-overview__rank">—</Unavailable>
        </article>
        <article className="teacher-student-overview__card">
          <h3>
            <LineChartOutlined /> Xu hướng
          </h3>
          <Unavailable className="teacher-student-overview__trend">
            <span className="teacher-student-overview__trend-icon">—</span>
            <div>
              <strong>Chưa đủ dữ liệu</strong>
              <small>Cần thêm bài đã chấm để xác định xu hướng</small>
            </div>
          </Unavailable>
        </article>
      </section>

      <section className="teacher-student-overview__insights" aria-label="Nhận định">
        <article className="teacher-student-overview__insight teacher-student-overview__insight--good">
          <h3>
            <CheckSquareFilled /> Điểm mạnh nổi bật
          </h3>
          <Unavailable>Chưa có dữ liệu</Unavailable>
        </article>
        <article className="teacher-student-overview__insight teacher-student-overview__insight--bad">
          <h3>
            <WarningFilled /> Cần cải thiện
          </h3>
          <Unavailable>Chưa có dữ liệu</Unavailable>
        </article>
      </section>

      <section className="teacher-student-overview__charts">
        <article className="teacher-student-overview__card">
          <h3>Biểu đồ điểm theo thời gian</h3>
          <Unavailable className="teacher-student-overview__chart">
            <div className="teacher-student-overview__chart-grid" aria-hidden="true">
              {CHART_TICKS.map((tick) => (
                <div key={tick}>
                  <span>{tick}</span>
                </div>
              ))}
            </div>
            <p>Chưa có bài đã chấm trong khoảng thời gian này</p>
          </Unavailable>
        </article>
        <article className="teacher-student-overview__card">
          <h3>Chi tiết bài đã chọn</h3>
          <Unavailable className="teacher-student-overview__selected">
            <span className="teacher-student-overview__selected-icon">
              <FileTextOutlined />
            </span>
            <strong>Chọn một điểm trên biểu đồ để xem chi tiết bài</strong>
            <small>Nhấn vào một điểm trên biểu đồ để xem thông tin bài kiểm tra.</small>
          </Unavailable>
        </article>
      </section>
    </div>
  );
}
