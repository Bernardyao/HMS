import { redirect } from 'next/navigation';

export default function Home() {
  // 简单逻辑：直接引导至登录页
  redirect('/login');
}