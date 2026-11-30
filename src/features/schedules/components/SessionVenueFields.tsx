import type { ReactNode } from 'react';
import { EnvironmentOutlined, SwapOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Input, Select } from 'antd';
import {
  SESSION_VENUE_LABELS,
  SESSION_VENUE_LIMITS,
  type SessionVenueErrors,
  type SessionVenueMode,
  type SessionVenueValue,
} from '../utils/sessionVenue.utils';

interface SessionVenueFieldsProps {
  /** Prefix for input ids, so the create panel and the edit modal can both be open. */
  idPrefix: string;
  value: SessionVenueValue;
  onChange: (value: SessionVenueValue) => void;
  /** Shown under each input; pass them only after the user tried to save. */
  errors?: SessionVenueErrors;
}

const modeIcons: Record<SessionVenueMode, ReactNode> = {
  offline: <EnvironmentOutlined />,
  online: <VideoCameraOutlined />,
  hybrid: <SwapOutlined />,
};

const modeOptions = (Object.keys(SESSION_VENUE_LABELS) as SessionVenueMode[]).map((mode) => ({
  value: mode,
  label: (
    <span className="session-venue-fields__option">
      {modeIcons[mode]}
      {SESSION_VENUE_LABELS[mode]}
    </span>
  ),
}));

const modeHints: Record<SessionVenueMode, string> = {
  offline: 'Học tại lớp, nhập địa chỉ hoặc phòng học.',
  online: 'Học qua Google Meet, Zoom… nhập link phòng học.',
  hybrid: 'Có lớp trực tiếp và đồng thời phát online.',
};

export function SessionVenueFields({ idPrefix, value, onChange, errors }: SessionVenueFieldsProps) {
  const locationId = `${idPrefix}-location`;
  const linkId = `${idPrefix}-meeting-link`;

  return (
    <div className="session-venue-fields">
      <div className="teacher-create-panel__field">
        <span className="session-venue-fields__label" id={`${idPrefix}-venue-mode`}>Hình thức học</span>
        <Select<SessionVenueMode>
          aria-labelledby={`${idPrefix}-venue-mode`}
          className="teacher-create-panel__input"
          value={value.mode}
          options={modeOptions}
          onChange={(mode) => onChange({ ...value, mode })}
        />
        <p className="teacher-create-panel__note">{modeHints[value.mode]}</p>
      </div>

      {value.mode !== 'online' && (
        <div className="teacher-create-panel__field">
          <label htmlFor={locationId}>Địa chỉ / phòng học</label>
          <Input
            id={locationId}
            value={value.location}
            placeholder="Ví dụ: Phòng 101, 12 Nguyễn Huệ, Quận 1"
            maxLength={SESSION_VENUE_LIMITS.location}
            prefix={<EnvironmentOutlined aria-hidden="true" />}
            status={errors?.location ? 'error' : undefined}
            aria-invalid={Boolean(errors?.location)}
            aria-describedby={errors?.location ? `${locationId}-error` : undefined}
            onChange={(event) => onChange({ ...value, location: event.target.value })}
            className="teacher-create-panel__input"
          />
          {errors?.location && (
            <p className="session-venue-fields__error" id={`${locationId}-error`} role="alert">{errors.location}</p>
          )}
        </div>
      )}

      {value.mode !== 'offline' && (
        <div className="teacher-create-panel__field">
          <label htmlFor={linkId}>Link buổi học</label>
          <Input
            id={linkId}
            type="url"
            value={value.meetingLink}
            placeholder="https://meet.google.com/..."
            maxLength={SESSION_VENUE_LIMITS.meetingLink}
            prefix={<VideoCameraOutlined aria-hidden="true" />}
            status={errors?.meetingLink ? 'error' : undefined}
            aria-invalid={Boolean(errors?.meetingLink)}
            aria-describedby={errors?.meetingLink ? `${linkId}-error` : undefined}
            onChange={(event) => onChange({ ...value, meetingLink: event.target.value })}
            className="teacher-create-panel__input"
          />
          {errors?.meetingLink && (
            <p className="session-venue-fields__error" id={`${linkId}-error`} role="alert">{errors.meetingLink}</p>
          )}
        </div>
      )}
    </div>
  );
}
