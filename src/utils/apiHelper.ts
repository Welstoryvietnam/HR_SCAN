/**
 * Tiện ích gọi API an toàn, chống crash khi server hoặc proxy trả về HTML thay vì JSON
 */
export async function safeFetchJson<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<{ ok: boolean; data?: T; error?: string; status?: number }> {
  try {
    if (String(input).includes('/api/ai/extract-documents') && typeof init?.body === 'string' && new TextEncoder().encode(init.body).byteLength > 4_000_000) {
      return { ok: false, error: 'Tổng dung lượng tài liệu quá lớn cho một lần trích xuất. Vui lòng giảm dung lượng hoặc số trang PDF/ảnh của nhân viên này rồi thử lại.', status: 413 };
    }
    const headers = new Headers(init?.headers);
    const isApiCall = typeof input === 'string' && input.startsWith('/api/');
    const isPublicAuthCall =
      isApiCall &&
      (input.startsWith('/api/auth/login') ||
        input.startsWith('/api/auth/forgot-password') ||
        input.startsWith('/api/auth/reset-password'));
    // Attach the signed session only to this app's relative API URLs.
    if (isApiCall) {
      try {
        const user = JSON.parse(localStorage.getItem('hr_current_user') || 'null');
        if (user?.sessionToken) {
          headers.set('Authorization', `Bearer ${user.sessionToken}`);
        }
        if (user?.email && !headers.has('x-user-email')) {
          headers.set('x-user-email', String(user.email));
        }
      } catch { /* Login requests and tests may have no stored session. */ }
    }
    const res = await fetch(input, { ...init, headers });
    if (res.status === 401 && isApiCall && !isPublicAuthCall && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('hr-auth-session-expired'));
    }
    const text = await res.text();

    if (!text || text.trim() === '') {
      return {
        ok: false,
        status: res.status,
        error: res.ok ? undefined : `Máy chủ phản hồi rỗng (HTTP ${res.status}). Vui lòng thử lại.`,
      };
    }

    try {
      const data = JSON.parse(text);
      return { ok: res.ok, status: res.status, data, error: data?.error };
    } catch {
      // Nếu server/proxy trả về text hoặc HTML (ví dụ: lỗi Cloud Run, Vercel Edge, Nginx, hoặc 404/502)
      let sanitizedError = `Lỗi phản hồi từ máy chủ (HTTP ${res.status})`;
      if (text.includes('FUNCTION_INVOCATION_FAILED') || res.status === 500) {
        sanitizedError = 'Máy chủ API gặp lỗi nội bộ (HTTP 500 - FUNCTION_INVOCATION_FAILED). Chưa lưu được dữ liệu; vui lòng kiểm tra Runtime Logs trên Vercel.';
      } else if (res.status === 404 || text.includes('NOT_FOUND') || text.includes('The page could not be found')) {
        sanitizedError = 'Không tìm thấy máy chủ API (HTTP 404). Chưa lưu được dữ liệu; hãy giữ nguyên trang và kiểm tra cấu hình máy chủ.';
      } else if (res.status === 405) {
        sanitizedError = 'API chưa được triển khai đúng trên máy chủ (HTTP 405). Vui lòng kiểm tra cấu hình Vercel.';
      } else if (res.status === 413) {
        sanitizedError = 'Tài liệu vượt giới hạn dung lượng máy chủ (HTTP 413). Vui lòng giảm dung lượng PDF hoặc số ảnh.';
      } else if (text.trim().startsWith('<') || text.includes('<html')) {
        sanitizedError = `Máy chủ trả về trang HTML thay vì JSON (HTTP ${res.status}).`;
      } else if (text.includes('did not match the expected pattern') || text.includes('pattern')) {
        sanitizedError = 'Dữ liệu phản hồi hoặc ảnh chưa đúng định dạng chuẩn.';
      } else if (text.trim().length > 0 && text.trim().length < 200) {
        sanitizedError = text.trim();
      }

      return {
        ok: false,
        error: sanitizedError,
      };
    }
  } catch (err) {
    const rawMsg = (err as Error)?.message || '';
    let userMsg = rawMsg || 'Không thể kết nối đến máy chủ.';
    if (/failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(rawMsg)) {
      const local = typeof window !== 'undefined' && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
      userMsg = local
        ? 'Không kết nối được máy chủ local. Hãy khởi động lại máy chủ; để lưu cloud, bản local cần cấu hình Firebase. Giữ nguyên trang để tránh mất dữ liệu chưa lưu.'
        : 'Mất kết nối tới máy chủ. Hãy kiểm tra mạng rồi thử lưu lại. Giữ nguyên trang để tránh mất dữ liệu chưa lưu.';
    } else if (rawMsg.includes('did not match the expected pattern') || rawMsg.includes('pattern')) {
      userMsg = 'Định dạng dữ liệu không tương thích trên trình duyệt hiện tại. Đang chuyển sang chế độ tự động tối ưu.';
    }
    return {
      ok: false,
      error: userMsg,
    };
  }
}
