export interface TuitionBank { bin: string; name: string }
export interface TuitionPayment {
  paymentId: string; paymentMethod: 'Cash' | 'VietQR'; status: 'Pending' | 'Confirmed' | 'Rejected';
  reportedAt: string; reviewedAt: string | null; reportedByUserId: string; reviewedByUserId: string | null;
  bankBin: string | null; bankAccountNumber: string | null; bankAccountHolderName: string | null; transferContent: string | null;
}
export interface TuitionInvoice {
  invoiceId: string; classId: string; className: string; studentId: string; studentName: string;
  month: number; year: number; periodMonths: number; amount: number; dueDate: string;
  status: 'Draft' | 'Review' | 'Unpaid' | 'Pending' | 'Paid'; isOverdue: boolean; feeType: string; unitAmount: number; units: number;
  payments: TuitionPayment[];
  periodStart?: string; periodEnd?: string; periodNumber?: number; cycleSessions?: number;
  reviewDeadline?: string | null; publishedAt?: string | null;
  sessions?: { sessionId: string; startDateTime: string; unitAmount: number }[];
}
export interface TuitionCheckout {
  invoiceId: string; bankBin: string; bankName: string; accountNumber: string; accountHolder: string;
  amount: number; transferContent: string; qrUrl: string; qrTransferContent?: string;
}
export interface TuitionSettingsInput { feeType: string; feeAmount: number; cycleSessions: number }
export interface TuitionSettingsPreviewRow { studentName: string; before: number; after: number; units: number; status: string }
export interface TuitionDateRange { startDate: string; endDate: string | null }
export interface TuitionDates extends TuitionDateRange {
  /** First day of the student's current billing cycle (shown as the start date). */
  cycleStartDate: string
  /** Last day of the student's current billing cycle (if known). */
  cycleEndDate?: string | null
  /** Earliest start date that does not overlap already-published invoices. */
  minStartDate?: string | null
  /** Earliest last-study date that does not cut into an already published invoice. */
  minEndDate: string
  cycleNumber: number
  invoiceId?: string | null
  status?: string | null
  feeType?: string | null
  editable: boolean
  lockedReason: string | null
}
export interface TuitionDatesInput extends TuitionDateRange { reason: string; invoiceId?: string | null }
export interface TuitionDatesSaveInput extends TuitionDatesInput { expectedFingerprint: string }
export interface TuitionDatesPreview {
  fingerprint: string;
  invoices: { invoiceId: string; before: number; after: number; addedSessions: number; removedSessions: number }[];
}
export interface TuitionDateStudent { studentId: string; studentName: string; invoiceId?: string | null }
