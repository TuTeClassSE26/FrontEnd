export interface TeachingWindow {
  start: string;
  end: string;
}

export interface TeachingWindowFormData {
  start: string;
  end: string;
}

// Request body cho PUT /api/users/me/teaching-window.
export interface UpdateTeachingWindowRequest {
  start: string;
  end: string;
}
