import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js Middleware - 服务端路由守卫
 * 
 * 在服务端拦截请求，检查用户的认证状态和角色权限。
 * 这是对客户端 useAuthGuard 的补充 —— 即使 JS 被禁用或绕过，
 * 也无法访问受保护的路由。
 * 
 * 注意：中间件运行在 Edge Runtime，只能读取 cookie/header，
 * 无法直接验证 JWT 签名（需要 Node.js crypto）。
 * 这里做的是 "有没有 token" 的快速检查。
 * 真正的 JWT 验证由后端 JwtAuthenticationFilter 执行。
 */

const PUBLIC_PATHS = ['/login', '/favicon.ico'];
const STATIC_PREFIX = ['/_next', '/api'];
const PROTECTED_PREFIX = ['/admin', '/doctor', '/nurse', '/cashier', '/pharmacist'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 跳过静态资源和 API 代理
  if (STATIC_PREFIX.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // 公开页面不拦截
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIX.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (!isProtected) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('hms_at')?.value;
  if (!accessToken) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * 匹配所有路径，排除：
     * - _next/static (静态文件)
     * - _next/image (图片优化)
     * - favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
