export interface TuitionBank { bin: string; name: string }
export interface TuitionPayment {
  paymentId: string; paymentMethod: 'Cash' | 'VietQR'; status: 'Pending' | 'Confirmed' | 'Rejected';
  reportedAt: string; reviewedAt: string | null; reportedByUserId: string; reviewedByUserId: string | null;
  bankBin: string | null; bankAccountNumber: string | null; bankAccountHolderName: string | null; transferContent: string | null;
}
export interface TuitionInvoice {
  invoiceId: string; classId: string; className: string; studentId: string; studentName: string;
  month: number; year: number; periodMonths: number; amount: number; dueDate: string;
  status: 'Unpaid' | 'Pending' | 'Paid'; isOverdue: boolean; feeType: string; unitAmount: number; units: number;
  payments: TuitionPayment[];
  periodStart?: string; periodEnd?: string; periodNumber?: number; cycleSessions?: number;
}
export interface TuitionCheckout {
  invoiceId: string; bankBin: string; bankName: string; accountNumber: string; accountHolder: string;
  amount: number; transferContent: string; qrUrl: string; qrTransferContent?: string;
}
export interface TuitionPeriodInput { month: number; year: number; dueDate?: string; expectedTotal?: number }
export interface TuitionPreview {
  month: number; year: number; periodMonths: number; periodEnd: string; dueDate: string;
  feeType: string; unitAmount: number;
  students: { studentId: string; studentName: string; units: number; amount: number }[];
}
