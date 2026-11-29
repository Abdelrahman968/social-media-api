export interface ApiErrorDetail {
  field?: string;
  message?: string;
  code?: string;
  solution?: string;
}

export interface ApiResponseError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
