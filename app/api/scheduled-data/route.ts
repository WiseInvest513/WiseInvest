/**
 * Scheduled Data API Route
 * 
 * 用于管理定时数据获取服务
 * - GET: 获取定时器状态
 * - POST: 启动/停止定时器
 * - POST /trigger: 手动触发任务
 */

import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { WISE_DEV_PREVIEW_COOKIE, isDevPreviewAdminCookieValue } from '@/lib/identity/dev-preview';
import { ScheduledDataService } from '@/lib/services/ScheduledDataService';

// Force dynamic to prevent Vercel from caching stale data at build time
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function matchesCronSecret(expected: string, provided: string) {
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

/**
 * 定时任务端点必须受保护：此前 POST 完全匿名可用，
 * 任何人都能远程启停定时器或触发抓取，耗尽上游配额与函数时长。
 * 放行条件（满足其一）：携带正确的 CRON_SECRET / dev 预览管理员 / 已登录 ADMIN。
 */
async function isAuthorized(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authorization = request.headers.get('authorization') ?? '';
    if (matchesCronSecret(`Bearer ${cronSecret}`, authorization)) return true;
  }

  const isDevAdmin = isDevPreviewAdminCookieValue(request.cookies.get(WISE_DEV_PREVIEW_COOKIE)?.value);
  if (isDevAdmin) return true;

  const session = await auth();
  return Boolean(session?.user?.id) && session?.user?.role === 'ADMIN';
}

function unauthorized() {
  return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
}

export async function GET(request: NextRequest) {
  try {
    if (!(await isAuthorized(request))) return unauthorized();

    return NextResponse.json({
      success: true,
      message: '定时器服务运行中',
      timers: {
        stock: '每天 3:00',
        index: '每天 3:30',
        crypto: '每天 4:00',
        domestic: '每天 4:30',
      },
    });
  } catch (error) {
    console.error('[scheduled-data] 获取定时器状态失败', error);
    return NextResponse.json(
      { success: false, error: 'Internal error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAuthorized(request))) return unauthorized();

    const { action, task } = await request.json();
    
    if (action === 'start') {
      ScheduledDataService.startAllTimers();
      return NextResponse.json({
        success: true,
        message: '所有定时器已启动',
      });
    }
    
    if (action === 'stop') {
      ScheduledDataService.stopAllTimers();
      return NextResponse.json({
        success: true,
        message: '所有定时器已停止',
      });
    }
    
    const allowedTasks = ['stock', 'index', 'crypto', 'domestic'] as const;
    type AllowedTask = (typeof allowedTasks)[number];
    const isAllowedTask = (value: unknown): value is AllowedTask =>
      typeof value === 'string' && (allowedTasks as readonly string[]).includes(value);

    if (action === 'trigger' && isAllowedTask(task)) {
      await ScheduledDataService.triggerTask(task);
      return NextResponse.json({
        success: true,
        message: `任务 ${task} 已触发`,
      });
    }
    
    return NextResponse.json(
      { success: false, error: '无效的操作' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[scheduled-data] 操作失败', error);
    return NextResponse.json(
      { success: false, error: 'Internal error' },
      { status: 500 }
    );
  }
}
